import "reflect-metadata";
import { beforeEach, describe, expect, test } from "bun:test";
import type { IStorage } from "../../domain/storage/storage";
import {
  DEFAULT_ICON_PATH,
  DuplicateTechnologyNameError,
  Technology,
  type TechnologyContent,
  type TechnologyProps,
} from "../../domain/technology/technology";
import type {
  ITechnologyRepository,
  ProductCountScope,
} from "../../domain/technology/technologyRepository";
import { TechnologyInteractor } from ".";

// NOTE: Infra (repository・storage) はメモリ上のモックに置き換え、ビジネスロジックだけを確かめる

class InMemoryTechnologyRepository implements ITechnologyRepository {
  records: TechnologyProps[] = [];
  /** 使用技術 ID ごとの Product (公開済みか) */
  products = new Map<string, { published: boolean }[]>();
  /** 受け取った件数の数え方 */
  scopes: ProductCountScope[] = [];

  async findAllWithProductCount(scope: ProductCountScope) {
    this.scopes.push(scope);
    return [...this.records]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((record) => ({
        technology: toEntity(record),
        productCount: this.count(record.id, scope),
      }));
  }
  async findById(id: string) {
    const record = this.records.find((r) => r.id === id);
    return record && toEntity(record);
  }
  async countProducts(id: string, scope: ProductCountScope) {
    this.scopes.push(scope);
    return this.count(id, scope);
  }
  async create(id: string, content: TechnologyContent) {
    if (this.records.some((r) => r.name === content.name)) {
      throw new DuplicateTechnologyNameError(content.name);
    }
    const now = new Date();
    const record = { id, ...content, createdAt: now, updatedAt: now };
    this.records.push(record);
    return toEntity(record);
  }
  async update(technology: Technology) {
    if (this.records.some((r) => r.name === technology.name && r.id !== technology.id)) {
      throw new DuplicateTechnologyNameError(technology.name);
    }
    const record = this.records.find((r) => r.id === technology.id);
    if (!record) return undefined;
    Object.assign(record, { ...technology.content, updatedAt: new Date() });
    return toEntity(record);
  }
  async delete(id: string) {
    const technology = await this.findById(id);
    this.records = this.records.filter((r) => r.id !== id);
    this.products.delete(id);
    return technology;
  }
  async existsByIconKey(iconKey: string) {
    return this.records.some((r) => r.iconKey === iconKey);
  }

  private count(id: string, { includeDrafts }: ProductCountScope) {
    return (this.products.get(id) ?? []).filter((p) => includeDrafts || p.published).length;
  }
}

const toEntity = (record: TechnologyProps) => new Technology({ ...record });

class InMemoryStorage implements IStorage {
  keys = new Set<string>();
  failDelete = false;

  async list() {
    return [];
  }
  async exists(key: string) {
    return this.keys.has(key);
  }
  async put(key: string) {
    this.keys.add(key);
  }
  async putStream(key: string, data: ReadableStream<Uint8Array>) {
    await data.cancel();
    this.keys.add(key);
  }
  async delete(key: string) {
    if (this.failDelete) throw new Error("delete failed");
    this.keys.delete(key);
  }
  getUrl(key: string) {
    return `https://cdn.example.com/${key}`;
  }
}

const iconKey = (n: number) =>
  `technologies/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
const MISSING_ID = "0193b2c4-0000-7000-8000-000000000000";

let repository: InMemoryTechnologyRepository;
let storage: InMemoryStorage;
let interactor: TechnologyInteractor;

const created = async (name: string, icon: string | null = null) => {
  if (icon) storage.keys.add(icon);
  const result = await interactor.create({ name, iconKey: icon });
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.data;
};

beforeEach(() => {
  repository = new InMemoryTechnologyRepository();
  storage = new InMemoryStorage();
  interactor = new TechnologyInteractor(repository, storage);
});

describe("create", () => {
  test("UUID v7 の ID で作成し、技術名の前後の空白を除く。アイコン未設定ならデフォルトアイコン", async () => {
    const technology = await created("  TypeScript  ");
    expect(technology.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(technology).toMatchObject({
      name: "TypeScript",
      iconKey: null,
      iconUrl: DEFAULT_ICON_PATH,
    });
  });

  test("アイコンを設定すると配信 URL を返す", async () => {
    const technology = await created("TypeScript", iconKey(1));
    expect(technology).toMatchObject({
      iconKey: iconKey(1),
      iconUrl: `https://cdn.example.com/${iconKey(1)}`,
    });
  });

  test("技術名が空ならフィールドのエラーを返す", async () => {
    expect(await interactor.create({ name: "  " })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { name: ["技術名を入力してください"] } },
    });
    expect(repository.records).toEqual([]);
  });

  test("ほかの種別の画像のキーは受け付けない", async () => {
    const result = await interactor.create({
      name: "TypeScript",
      iconKey: "careers/0193b2c4-0000-7000-8000-000000000001.png",
    });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
  });

  test("アイコンの画像が保存されていなければ VALIDATION_ERROR", async () => {
    expect(await interactor.create({ name: "TypeScript", iconKey: iconKey(1) })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { iconKey: [expect.any(String)] } },
    });
  });

  test("技術名が重複したら CONFLICT を返す (フィールドのエラー付き)", async () => {
    await created("TypeScript");
    expect(await interactor.create({ name: "TypeScript" })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT", fieldErrors: { name: ["「TypeScript」はすでに使われています"] } },
    });
  });
});

describe("list / get", () => {
  test("list は渡した数え方で Product の件数を数える", async () => {
    const technology = await created("TypeScript");
    repository.products.set(technology.id, [{ published: true }, { published: false }]);

    expect(await interactor.list({ includeDrafts: false })).toMatchObject({
      ok: true,
      data: [
        { id: technology.id, name: "TypeScript", iconUrl: DEFAULT_ICON_PATH, productCount: 1 },
      ],
    });
    expect(await interactor.list({ includeDrafts: true })).toMatchObject({
      ok: true,
      data: [{ productCount: 2 }],
    });
  });

  test("get は下書きを含めて Product の件数を数える", async () => {
    const technology = await created("TypeScript");
    repository.products.set(technology.id, [{ published: true }, { published: false }]);

    expect(await interactor.get(technology.id)).toMatchObject({
      ok: true,
      data: { productCount: 2 },
    });
    expect(repository.scopes.at(-1)).toEqual({ includeDrafts: true });
  });

  test("存在しない・ID の形式でないなら NOT_FOUND", async () => {
    expect(await interactor.get(MISSING_ID)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await interactor.get("not-an-id")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("update", () => {
  test("技術名を変える。自分と同じ名前のままでもよい", async () => {
    const technology = await created("TS");
    expect(await interactor.update(technology.id, { name: "TypeScript" })).toMatchObject({
      ok: true,
      data: { id: technology.id, name: "TypeScript" },
    });
    expect(await interactor.update(technology.id, { name: "TypeScript" })).toMatchObject({
      ok: true,
    });
  });

  test("アイコンを差し替えたら古い画像を削除し、同じなら残す", async () => {
    const technology = await created("TypeScript", iconKey(1));
    await interactor.update(technology.id, { name: "TS", iconKey: iconKey(1) });
    expect(storage.keys.has(iconKey(1))).toBe(true);

    storage.keys.add(iconKey(2));
    expect(
      await interactor.update(technology.id, { name: "TS", iconKey: iconKey(2) }),
    ).toMatchObject({ ok: true, data: { iconKey: iconKey(2) } });
    expect(storage.keys.has(iconKey(1))).toBe(false);

    expect(await interactor.update(technology.id, { name: "TS", iconKey: null })).toMatchObject({
      ok: true,
      data: { iconKey: null, iconUrl: DEFAULT_ICON_PATH },
    });
    expect(storage.keys.has(iconKey(2))).toBe(false);
  });

  test("ほかの使用技術が使っているアイコンは削除しない", async () => {
    const a = await created("TypeScript", iconKey(1));
    await created("JavaScript", iconKey(1));
    await interactor.update(a.id, { name: "TypeScript", iconKey: null });
    expect(storage.keys.has(iconKey(1))).toBe(true);
  });

  test("新しいアイコンの画像が保存されていなければ VALIDATION_ERROR (何も変えない)", async () => {
    const technology = await created("TypeScript", iconKey(1));
    expect(
      await interactor.update(technology.id, { name: "TS", iconKey: iconKey(2) }),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    expect(repository.records[0]).toMatchObject({ name: "TypeScript", iconKey: iconKey(1) });
    expect(storage.keys.has(iconKey(1))).toBe(true);
  });

  test("ほかの使用技術と重複したら CONFLICT (アイコンは消さない)、存在しなければ NOT_FOUND", async () => {
    await created("TypeScript");
    const go = await created("Go", iconKey(1));
    expect(await interactor.update(go.id, { name: "TypeScript", iconKey: null })).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(storage.keys.has(iconKey(1))).toBe(true);
    expect(await interactor.update(MISSING_ID, { name: "Rust" })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  test("入力が不正なら、使用技術を探す前に VALIDATION_ERROR を返す", async () => {
    expect(await interactor.update(MISSING_ID, { name: "" })).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });
});

describe("delete", () => {
  test("物理削除してアイコンも削除し、存在しなければ NOT_FOUND", async () => {
    const technology = await created("TypeScript", iconKey(1));
    expect(await interactor.delete(technology.id)).toEqual({ ok: true, data: null });
    expect(repository.records).toEqual([]);
    expect(storage.keys.has(iconKey(1))).toBe(false);
    expect(await interactor.delete(technology.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  test("アイコンの削除に失敗しても削除自体は成功にする", async () => {
    const technology = await created("TypeScript", iconKey(1));
    storage.failDelete = true;
    expect(await interactor.delete(technology.id)).toEqual({ ok: true, data: null });
    expect(repository.records).toEqual([]);
  });
});
