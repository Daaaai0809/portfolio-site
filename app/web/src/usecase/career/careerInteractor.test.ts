import "reflect-metadata";
import { beforeEach, describe, expect, test } from "bun:test";
import { Career, type CareerContent, type CareerProps } from "../../domain/career/career";
import type { ICareerRepository } from "../../domain/career/careerRepository";
import type { IStorage } from "../../domain/storage/storage";
import { DEFAULT_IMAGE_PATH } from "../../lib/image-url";
import { CareerInteractor } from "./careerInteractor";

// NOTE: Infra (repository / 画像の保存先) はメモリ上のモックに置き換え、ビジネスロジックだけを確かめる

class InMemoryCareerRepository implements ICareerRepository {
  /** 保存している値。実際の repository と同じく、呼び出し側には毎回新しいエンティティを返す */
  records: CareerProps[] = [];
  /** reorder の確認と更新の間に、ほかのリクエストが経歴を増減させた状況を再現する */
  reorderConflicts = false;

  async findAll() {
    return [...this.records].sort((a, b) => a.sortOrder - b.sortOrder).map(toEntity);
  }
  async findById(id: string) {
    const record = this.records.find((r) => r.id === id);
    return record && toEntity(record);
  }
  async append(id: string, content: CareerContent) {
    const now = new Date();
    const record: CareerProps = {
      ...content,
      id,
      sortOrder: Math.max(-1, ...this.records.map((r) => r.sortOrder)) + 1,
      createdAt: now,
      updatedAt: now,
    };
    this.records.push(record);
    return toEntity(record);
  }
  async update(career: Career) {
    const record = this.records.find((r) => r.id === career.id);
    if (!record) return undefined;
    Object.assign(record, career.content, { updatedAt: new Date() });
    return toEntity(record);
  }
  async delete(id: string) {
    const career = await this.findById(id);
    this.records = this.records.filter((r) => r.id !== id);
    return career;
  }
  async existsByIconKey(iconKey: string) {
    return this.records.some((record) => record.iconKey === iconKey);
  }
  async reorder(ids: string[]) {
    if (this.reorderConflicts) return false;
    const existing = new Set(this.records.map((record) => record.id));
    if (ids.length !== existing.size || !ids.every((id) => existing.has(id))) return false;
    ids.forEach((id, index) => {
      const record = this.records.find((r) => r.id === id);
      if (record) record.sortOrder = index;
    });
    return true;
  }
}

const toEntity = (record: CareerProps) => new Career({ ...record });

class InMemoryStorage implements IStorage {
  keys = new Set<string>();
  failDelete = false;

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

const iconKey = (n: number) => `careers/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
const MISSING_ID = "0193b2c4-0000-7000-8000-000000000000";

const input = (overrides: Record<string, unknown> = {}) => ({
  organization: "組織",
  startDate: "2020-04-01",
  ...overrides,
});

let repository: InMemoryCareerRepository;
let storage: InMemoryStorage;
let interactor: CareerInteractor;

const created = async (overrides: Record<string, unknown> = {}) => {
  const result = await interactor.create(input(overrides));
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.data;
};

beforeEach(() => {
  repository = new InMemoryCareerRepository();
  storage = new InMemoryStorage();
  interactor = new CareerInteractor(repository, storage);
});

describe("create", () => {
  test("UUID v7 の ID で末尾に追加し、空の任意項目は null にする", async () => {
    const first = await created({ department: "  ", summary: "", endDate: "" });
    const second = await created({ organization: "  次の組織  " });

    expect(first.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(first).toMatchObject({
      sortOrder: 0,
      department: null,
      summary: null,
      endDate: null,
      iconKey: null,
      // NOTE: アイコンが未設定ならストレージを使わずデフォルトアイコンにする
      iconUrl: DEFAULT_IMAGE_PATH,
    });
    expect(second).toMatchObject({ sortOrder: 1, organization: "次の組織" });
  });

  test("組織名が無い・終了日が開始日より前・開始日が無いならフィールドごとのエラーを返す", async () => {
    expect(await interactor.create(input({ organization: " " }))).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: { organization: ["組織名を入力してください"] },
      },
    });
    expect(await interactor.create(input({ endDate: "2020-03-31" }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { endDate: ["終了日は開始日以降の日付にしてください"] } },
    });
    expect(await interactor.create({ organization: "組織" })).toMatchObject({
      ok: false,
      error: { fieldErrors: { startDate: [expect.any(String)] } },
    });
    expect(repository.records).toHaveLength(0);
  });

  test("開始日と同じ終了日は受け付ける", async () => {
    expect((await interactor.create(input({ endDate: "2020-04-01" }))).ok).toBe(true);
  });

  test("保存済みのアイコンは配信 URL を返し、保存されていないキーは拒否する", async () => {
    storage.keys.add(iconKey(1));
    expect((await created({ iconKey: iconKey(1) })).iconUrl).toBe(
      `https://cdn.example.com/${iconKey(1)}`,
    );
    expect(await interactor.create(input({ iconKey: iconKey(2) }))).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { iconKey: [expect.any(String)] } },
    });
  });
});

describe("list / get", () => {
  test("表示順に並べて返す", async () => {
    const a = await created();
    const b = await created();
    const list = await interactor.list();
    expect(list.ok && list.data.map((career) => career.id)).toEqual([a.id, b.id]);
  });

  test("存在しない・形式が正しくない ID は NOT_FOUND", async () => {
    const career = await created();
    expect(await interactor.get(career.id)).toMatchObject({ ok: true, data: { id: career.id } });
    for (const id of [MISSING_ID, "not-an-id"]) {
      expect(await interactor.get(id)).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    }
  });
});

describe("update", () => {
  test("すべての項目を置き換え、表示順は変えない", async () => {
    await created();
    const career = await created({ department: "部署", summary: "概要" });
    const result = await interactor.update(career.id, {
      organization: "新しい組織",
      startDate: "2021-01-01",
      endDate: "2022-12-31",
    });
    expect(result).toMatchObject({
      ok: true,
      data: { organization: "新しい組織", department: null, summary: null, sortOrder: 1 },
    });
  });

  test("アイコンを差し替え・削除したら古い画像を削除する", async () => {
    storage.keys.add(iconKey(1)).add(iconKey(2));
    const career = await created({ iconKey: iconKey(1) });

    expect((await interactor.update(career.id, input({ iconKey: iconKey(2) }))).ok).toBe(true);
    expect([...storage.keys]).toEqual([iconKey(2)]);

    expect((await interactor.update(career.id, input({ iconKey: null }))).ok).toBe(true);
    expect(storage.keys.size).toBe(0);
  });

  test("アイコンを変えなければ画像は残す", async () => {
    storage.keys.add(iconKey(1));
    const career = await created({ iconKey: iconKey(1) });
    expect((await interactor.update(career.id, input({ iconKey: iconKey(1) }))).ok).toBe(true);
    expect(storage.keys.has(iconKey(1))).toBe(true);
  });

  test("保存されていないアイコンへの差し替えは拒否し、経歴を変えない", async () => {
    const career = await created();
    expect(
      await interactor.update(career.id, input({ iconKey: iconKey(9), organization: "X" })),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    expect((await repository.findById(career.id))?.organization).toBe("組織");
  });

  test("古い画像の削除に失敗しても編集は成功する", async () => {
    storage.keys.add(iconKey(1));
    const career = await created({ iconKey: iconKey(1) });
    storage.failDelete = true;
    expect((await interactor.update(career.id, input({ iconKey: null }))).ok).toBe(true);
  });

  test("存在しない経歴は NOT_FOUND", async () => {
    expect(await interactor.update(MISSING_ID, input())).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("delete", () => {
  test("物理削除し、アイコンも削除する", async () => {
    storage.keys.add(iconKey(1));
    const career = await created({ iconKey: iconKey(1) });
    expect(await interactor.delete(career.id)).toEqual({ ok: true, data: null });
    expect(repository.records).toHaveLength(0);
    expect(storage.keys.size).toBe(0);
    expect(await interactor.delete(career.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  test("ほかの経歴がまだ参照しているアイコンは削除しない", async () => {
    storage.keys.add(iconKey(1));
    const a = await created({ iconKey: iconKey(1) });
    const b = await created({ iconKey: iconKey(1) });

    expect((await interactor.update(a.id, input({ iconKey: null }))).ok).toBe(true);
    expect(storage.keys.has(iconKey(1))).toBe(true);

    expect((await interactor.delete(b.id)).ok).toBe(true);
    expect(storage.keys.has(iconKey(1))).toBe(false);
  });
});

describe("reorder", () => {
  test("渡した順に並べ替えた一覧を返す", async () => {
    const [a, b, c] = [await created(), await created(), await created()];
    const result = await interactor.reorder([c.id, a.id, b.id]);
    expect(result.ok && result.data.map((career) => [career.id, career.sortOrder])).toEqual([
      [c.id, 0],
      [a.id, 1],
      [b.id, 2],
    ]);
  });

  test("ID の集合が一致しなければ CONFLICT、重複は VALIDATION_ERROR", async () => {
    const a = await created();
    await created();
    expect(await interactor.reorder([a.id])).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(await interactor.reorder([a.id, a.id])).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  test("確認と更新の間に経歴が増減したら CONFLICT", async () => {
    const [a, b] = [await created(), await created()];
    repository.reorderConflicts = true;
    expect(await interactor.reorder([b.id, a.id])).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
  });
});
