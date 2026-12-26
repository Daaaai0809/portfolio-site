import "reflect-metadata";
import { beforeEach, describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import {
  type NewProduct,
  Product,
  type ProductProps,
  type ProductTechnology,
  type TechnologyToRegister,
  ThumbnailsChangedError,
  UnknownTechnologyError,
} from "../../domain/product/product";
import type {
  IProductRepository,
  ProductFilter,
  ProductSearchCondition,
} from "../../domain/product/productRepository";
import type { IStorage } from "../../domain/storage/storage";
import { DEFAULT_ICON_PATH } from "../../domain/technology/technology";
import type { IUnusedMediaRemover } from "../media";
import { ProductInteractor } from ".";

// NOTE: Infra (repository・storage) はメモリ上のモックに置き換え、ビジネスロジックだけを確かめる
//       (検索・使用技術の登録の SQL は infra の repository のテストで確かめる)

const TS = "0193b2c4-0000-7000-8000-0000000000a1";
const GO = "0193b2c4-0000-7000-8000-0000000000a2";
const TS_ICON = "technologies/0193b2c4-0000-7000-8000-0000000000f1.png";
const MISSING_ID = "0193b2c4-0000-7000-8000-000000000000";
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140.0.0.0 Safari/537.36";

class InMemoryProductRepository implements IProductRepository {
  records: ProductProps[] = [];
  technologies: ProductTechnology[] = [
    { id: TS, name: "TypeScript", iconKey: TS_ICON },
    { id: GO, name: "Go", iconKey: null },
  ];
  conditions: ProductSearchCondition[] = [];
  /** 受け取った登録する使用技術 */
  registered: TechnologyToRegister[][] = [];

  async search(condition: ProductSearchCondition) {
    this.conditions.push(condition);
    const matched = this.records.filter((r) => !condition.status || r.status === condition.status);
    return {
      products: matched.slice(condition.offset, condition.offset + condition.limit).map(toEntity),
      total: matched.length,
    };
  }
  async findById(id: string, filter: ProductFilter = {}) {
    const record = this.find(id, filter);
    return record && toEntity(record);
  }
  async incrementViews(id: string, filter: ProductFilter = {}) {
    const record = this.find(id, filter);
    if (!record) return undefined;
    record.views += 1;
    return toEntity(record);
  }
  async create(id: string, product: NewProduct, register: TechnologyToRegister[]) {
    const technologies = this.link(product.technologyIds, register);
    const now = new Date();
    const record: ProductProps = {
      id,
      title: product.title,
      summary: product.summary,
      thumbnails: product.thumbnails,
      status: product.status,
      publishedAt: product.publishedAt,
      views: 0,
      technologies,
      createdAt: now,
      updatedAt: now,
    };
    this.records.push(record);
    return toEntity(record);
  }
  async update(product: Product, register: TechnologyToRegister[], registeredKeys: string[]) {
    const record = this.records.find((r) => r.id === product.id);
    if (!record) return undefined;
    const keys = record.thumbnails.map((t) => t.key);
    if (keys.toSorted().join() !== registeredKeys.toSorted().join()) {
      throw new ThumbnailsChangedError();
    }
    Object.assign(record, {
      title: product.title,
      summary: product.summary,
      thumbnails: product.thumbnails,
      status: product.status,
      publishedAt: product.publishedAt,
      technologies: this.link(product.technologyIds, register),
      updatedAt: new Date(),
    });
    return toEntity(record);
  }
  async delete(id: string) {
    const product = await this.findById(id);
    this.records = this.records.filter((r) => r.id !== id);
    return product;
  }
  async deleteThumbnail(productId: string, thumbnailId: string) {
    const record = this.records.find((r) => r.id === productId);
    const thumbnail = record?.thumbnails.find((t) => t.id === thumbnailId);
    if (record) record.thumbnails = record.thumbnails.filter((t) => t !== thumbnail);
    return thumbnail;
  }

  private find(id: string, { status }: ProductFilter) {
    return this.records.find((r) => r.id === id && (!status || r.status === status));
  }
  /** ID の使用技術と、登録する (同じ名前があればそれを使う) 使用技術を紐付ける */
  private link(technologyIds: string[], register: TechnologyToRegister[]) {
    this.registered.push(register);
    const linked = technologyIds.map((id) => {
      const technology = this.technologies.find((t) => t.id === id);
      if (!technology) throw new UnknownTechnologyError();
      return technology;
    });
    for (const { id, name } of register) {
      let technology = this.technologies.find((t) => t.name === name);
      if (!technology) {
        technology = { id, name, iconKey: null };
        this.technologies.push(technology);
      }
      if (!linked.includes(technology)) linked.push(technology);
    }
    return linked.sort((a, b) => a.name.localeCompare(b.name));
  }
}

const toEntity = (record: ProductProps) =>
  new Product({ ...record, technologies: [...record.technologies] });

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

const ID = "0193b2c4-0000-7000-8000-0000000000b1";
const OTHER_ID = "0193b2c4-0000-7000-8000-0000000000b2";
const thumbnail = (n: number, productId = ID) =>
  `product/thumbnail/${productId}/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;
const url = (key: string) => `https://cdn.example.com/${key}`;

/** 本文から外されたメディアの削除の呼び出しを記録する (削除の判断は UnusedMediaRemover のテストで確かめる) */
class RecordingUnusedMediaRemover implements IUnusedMediaRemover {
  calls: { before: string; after?: string }[] = [];

  async removeUnused(before: string, after?: string) {
    this.calls.push({ before, after });
  }
  async removeAllUnused() {
    return ok({ deleted: 0, failed: 0 });
  }
}

let repository: InMemoryProductRepository;
let unusedMedia: RecordingUnusedMediaRemover;
let storage: InMemoryStorage;
let interactor: ProductInteractor;

const input = (overrides: Record<string, unknown> = {}) => ({
  title: "タイトル",
  summary: "# 概要",
  status: "published",
  ...overrides,
});

const created = async (overrides: Record<string, unknown> = {}) => {
  const result = await interactor.create(input(overrides));
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.data;
};

/** 登録済みのサムネイルを確認したうえで編集する */
const update = (id: string, value: ReturnType<typeof input>) =>
  interactor.update(id, {
    registeredThumbnailKeys:
      repository.records.find((r) => r.id === id)?.thumbnails.map((t) => t.key) ?? [],
    ...value,
  });

beforeEach(() => {
  repository = new InMemoryProductRepository();
  storage = new InMemoryStorage();
  unusedMedia = new RecordingUnusedMediaRemover();
  interactor = new ProductInteractor(repository, storage, unusedMedia);
});

describe("create", () => {
  test("UUID v7 の ID で作成し、公開状態なら投稿日を設定する。概要は Markdown のまま返す", async () => {
    const product = await created({ title: "  タイトル  ", technologyIds: [TS, TS] });
    expect(product.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(product).toMatchObject({
      title: "タイトル",
      summary: "# 概要",
      status: "published",
      views: 0,
      thumbnailUrl: null,
      thumbnails: [],
      technologies: [{ id: TS, name: "TypeScript", iconUrl: `https://cdn.example.com/${TS_ICON}` }],
    });
    expect(product.publishedAt).toBeInstanceOf(Date);
  });

  test("下書きなら投稿日は null。公開状態を省略したら下書きにする", async () => {
    expect(await created({ status: "draft" })).toMatchObject({ publishedAt: null });
    expect(await created({ status: undefined })).toMatchObject({
      status: "draft",
      publishedAt: null,
    });
  });

  test("タイトル・概要が無ければフィールドごとのエラーを返す", async () => {
    expect(await interactor.create(input({ title: " ", summary: "\n" }))).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: {
          title: ["タイトルを入力してください"],
          summary: ["概要を入力してください"],
        },
      },
    });
    expect(repository.records).toEqual([]);
  });

  test("指定した ID で作成し、サムネイルを渡した順に登録する。一覧で使う URL は先頭の画像", async () => {
    const keys = [thumbnail(2), thumbnail(1)];
    for (const key of keys) storage.keys.add(key);
    const product = await created({ id: ID, thumbnailKeys: keys });
    expect(product).toMatchObject({
      id: ID,
      thumbnailUrl: url(thumbnail(2)),
      thumbnails: keys.map((key) => ({ key, url: url(key) })),
    });
    expect(product.thumbnails[0]?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
  });

  test("サムネイルの画像が無い・ほかの Product のキー・形式の違うキーは VALIDATION_ERROR", async () => {
    storage.keys.add(thumbnail(1, OTHER_ID));
    const media = "products/0193b2c4-0000-7000-8000-000000000001.png";
    storage.keys.add(media);
    for (const key of [thumbnail(1), thumbnail(1, OTHER_ID), media]) {
      expect(await interactor.create(input({ id: ID, thumbnailKeys: [key] }))).toMatchObject({
        ok: false,
        error: { code: "VALIDATION_ERROR" },
      });
    }
    expect(repository.records).toEqual([]);
  });

  test("サムネイルは 5 枚まで登録できる", async () => {
    const keys = [1, 2, 3, 4, 5, 6].map((n) => thumbnail(n));
    for (const key of keys) storage.keys.add(key);
    expect(await interactor.create(input({ id: ID, thumbnailKeys: keys }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { thumbnailKeys: ["サムネイルは 5 枚まで登録できます"] } },
    });
    expect((await created({ id: ID, thumbnailKeys: keys.slice(0, 5) })).thumbnails).toHaveLength(5);
  });

  test("新しい技術名はその場で登録して紐付け、同じ名前があれば既存のものに紐付ける", async () => {
    const product = await created({
      technologyIds: [GO],
      newTechnologyNames: [" Rust ", "TypeScript", "", "Rust"],
    });
    expect(product.technologies.map((t) => t.name)).toEqual(["Go", "Rust", "TypeScript"]);
    expect(product.technologies.find((t) => t.name === "Rust")).toMatchObject({
      iconUrl: DEFAULT_ICON_PATH,
    });
    expect(product.technologies.find((t) => t.name === "TypeScript")?.id).toBe(TS);
    // NOTE: 空の名前・重複を除き、前後の空白を除いて、登録するときの ID を付けて渡す
    expect(repository.registered.at(-1)?.map((t) => t.name)).toEqual(["Rust", "TypeScript"]);
    expect(repository.registered.at(-1)?.[0]?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
  });

  test("存在しない使用技術を指定したら technologyIds のエラーを返す", async () => {
    expect(await interactor.create(input({ technologyIds: [MISSING_ID] }))).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: { technologyIds: ["使用技術を選び直してください"] },
      },
    });
  });
});

describe("update", () => {
  test("すべての項目と使用技術を置き換え、初めて公開したときに投稿日を設定する", async () => {
    const draft = await created({ status: "draft", technologyIds: [TS] });
    const result = await update(
      draft.id,
      input({ title: "公開", technologyIds: [GO], newTechnologyNames: ["Rust"] }),
    );
    expect(result).toMatchObject({
      ok: true,
      data: {
        title: "公開",
        status: "published",
        technologies: [{ id: GO, name: "Go" }, { name: "Rust" }],
      },
    });
    if (!result.ok) return;
    expect(result.data.publishedAt).toBeInstanceOf(Date);
  });

  test("公開後に下書きへ戻して公開し直しても投稿日は変えない", async () => {
    const product = await created();
    await update(product.id, input({ status: "draft" }));
    const republished = await update(product.id, input({ status: "published" }));
    expect(republished).toMatchObject({ ok: true, data: { publishedAt: product.publishedAt } });
  });

  test("サムネイルを並べ替え・追加し、外した画像は削除する。登録済みのものの ID は変えない", async () => {
    for (const n of [1, 2, 3]) storage.keys.add(thumbnail(n));
    const product = await created({ id: ID, thumbnailKeys: [thumbnail(1), thumbnail(2)] });
    const result = await update(ID, input({ thumbnailKeys: [thumbnail(3), thumbnail(2)] }));
    if (!result.ok) throw new Error("failed");
    expect(result.data.thumbnails.map((t) => t.key)).toEqual([thumbnail(3), thumbnail(2)]);
    expect(result.data.thumbnails[1]?.id).toBe(product.thumbnails[1]?.id ?? "");
    expect([...storage.keys]).toEqual([thumbnail(2), thumbnail(3)]);
  });

  test("新しいサムネイルの画像が無い・ほかの Product のものなら VALIDATION_ERROR (何も変えない)", async () => {
    storage.keys.add(thumbnail(1));
    storage.keys.add(thumbnail(2, OTHER_ID));
    await created({ id: ID, title: "元のタイトル", thumbnailKeys: [thumbnail(1)] });
    for (const key of [thumbnail(2), thumbnail(2, OTHER_ID)]) {
      expect(await update(ID, input({ title: "新", thumbnailKeys: [key] }))).toMatchObject({
        ok: false,
        error: { code: "VALIDATION_ERROR" },
      });
    }
    expect(repository.records[0]?.title).toBe("元のタイトル");
    expect(storage.keys.has(thumbnail(1))).toBe(true);
  });

  test("確認した後に登録済みのサムネイルが変わっていたら VALIDATION_ERROR (何も変えず、画像も消さない)", async () => {
    for (const n of [1, 2, 3]) storage.keys.add(thumbnail(n));
    await created({ id: ID, title: "元のタイトル", thumbnailKeys: [thumbnail(1), thumbnail(2)] });
    const save = (registeredThumbnailKeys: string[]) =>
      update(
        ID,
        input({
          title: "新",
          thumbnailKeys: [thumbnail(1), thumbnail(3)],
          registeredThumbnailKeys,
        }),
      );
    const changed = {
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { thumbnailKeys: [expect.any(String)] } },
    };
    // 追加されていた・削除されていた
    expect(await save([thumbnail(1)])).toMatchObject(changed);
    expect(await save([thumbnail(1), thumbnail(2), thumbnail(3)])).toMatchObject(changed);

    // 確認と保存の間に追加された
    const [first, second] = repository.records[0]?.thumbnails ?? [];
    if (!repository.records[0] || !first || !second) throw new Error("failed");
    repository.records[0].thumbnails = [first];
    storage.exists = async () => {
      if (repository.records[0]) repository.records[0].thumbnails = [first, second];
      return true;
    };
    expect(await save([thumbnail(1)])).toMatchObject(changed);
    expect(repository.records[0].title).toBe("元のタイトル");
    expect(storage.keys.size).toBe(3);
  });

  test("存在しなければ NOT_FOUND、存在しない使用技術なら VALIDATION_ERROR (サムネイルは消さない)", async () => {
    expect(await update(MISSING_ID, input())).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    storage.keys.add(thumbnail(1));
    const product = await created({ id: ID, thumbnailKeys: [thumbnail(1)] });
    expect(
      await update(product.id, input({ technologyIds: [MISSING_ID], thumbnailKeys: [] })),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    expect(storage.keys.has(thumbnail(1))).toBe(true);
  });
});

describe("get / getPublished / getPublishedSummary", () => {
  test("getPublished は公開済みだけを返し、閲覧数を 1 増やす", async () => {
    const product = await created();
    expect(await interactor.getPublished(product.id, { userAgent: BROWSER })).toMatchObject({
      ok: true,
      data: { views: 1 },
    });
    const draft = await created({ status: "draft" });
    expect(await interactor.getPublished(draft.id, { userAgent: BROWSER })).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(repository.records.find((r) => r.id === draft.id)?.views).toBe(0);
  });

  test("bot の User-Agent では閲覧数を増やさない", async () => {
    const product = await created();
    expect(
      await interactor.getPublished(product.id, { userAgent: "Twitterbot/1.0" }),
    ).toMatchObject({ ok: true, data: { views: 0 } });
    expect(await interactor.getPublished(product.id, {})).toMatchObject({
      ok: true,
      data: { views: 0 },
    });
  });

  test("getPublishedSummary は公開済みの概要だけを返し、閲覧数は増やさない", async () => {
    const product = await created();
    const summary = await interactor.getPublishedSummary(product.id);
    expect(summary).toMatchObject({ ok: true, data: { id: product.id, views: 0 } });
    expect(summary.ok && "summary" in summary.data).toBe(false);
    expect(repository.records.find((r) => r.id === product.id)?.views).toBe(0);

    const draft = await created({ status: "draft" });
    for (const id of [draft.id, "not-an-id"]) {
      expect(await interactor.getPublishedSummary(id)).toMatchObject({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    }
  });

  test("get は下書きも返し、閲覧数は増やさない", async () => {
    const draft = await created({ status: "draft" });
    expect(await interactor.get(draft.id)).toMatchObject({ ok: true, data: { views: 0 } });
    expect(await interactor.get("not-an-id")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("list", () => {
  test("公開サイトは公開済みだけを検索し、状態の絞り込みは無視する", async () => {
    await created();
    await created({ status: "draft" });
    const result = await interactor.list({ status: "draft" }, { includeDrafts: false });
    expect(result).toMatchObject({
      ok: true,
      data: { total: 1, page: 1, perPage: 20, totalPages: 1 },
    });
    expect(repository.conditions.at(-1)?.status).toBe("published");
  });

  test("admin は状態で絞り込め、未指定なら下書きを含めて検索する", async () => {
    await created();
    await created({ status: "draft" });
    expect(await interactor.list({}, { includeDrafts: true })).toMatchObject({
      ok: true,
      data: { total: 2 },
    });
    expect(await interactor.list({ status: "draft" }, { includeDrafts: true })).toMatchObject({
      ok: true,
      data: { total: 1 },
    });
  });

  test("検索条件を整えて渡す (不正な値は既定値、ページから offset を求める)", async () => {
    await interactor.list(
      {
        keyword: " 入門 ",
        technologyIds: [TS, "bad", TS],
        page: "3",
        perPage: "50",
        sort: "views",
        order: "bad",
      },
      { includeDrafts: true },
    );
    expect(repository.conditions.at(-1)).toEqual({
      keyword: "入門",
      technologyIds: [TS],
      status: undefined,
      sort: "views",
      order: "desc",
      offset: 100,
      limit: 50,
    });
  });

  test("一覧の項目は概要を含めず、使用技術とサムネイルの URL を含める", async () => {
    storage.keys.add(thumbnail(1));
    await created({ id: ID, technologyIds: [GO], thumbnailKeys: [thumbnail(1)] });
    const result = await interactor.list({}, { includeDrafts: false });
    if (!result.ok) throw new Error("failed");
    const [item] = result.data.items;
    expect(item).not.toHaveProperty("summary");
    expect(item).not.toHaveProperty("thumbnails");
    expect(item).toMatchObject({
      thumbnailUrl: `https://cdn.example.com/${thumbnail(1)}`,
      technologies: [{ name: "Go", iconUrl: DEFAULT_ICON_PATH }],
    });
  });
});

describe("deleteThumbnail", () => {
  test("1 枚だけを登録と画像の両方から削除し、その Product のものでなければ NOT_FOUND", async () => {
    storage.keys.add(thumbnail(1));
    storage.keys.add(thumbnail(2));
    const product = await created({ id: ID, thumbnailKeys: [thumbnail(1), thumbnail(2)] });
    const target = product.thumbnails[0]?.id ?? "";
    for (const [productId, id] of [
      [OTHER_ID, target],
      [ID, MISSING_ID],
      [ID, "not-an-id"],
    ] as const) {
      expect(await interactor.deleteThumbnail(productId, id)).toMatchObject({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    }
    expect(storage.keys.size).toBe(2);

    expect(await interactor.deleteThumbnail(ID, target)).toEqual({ ok: true, data: null });
    expect([...storage.keys]).toEqual([thumbnail(2)]);
    expect(await interactor.get(ID)).toMatchObject({
      ok: true,
      data: { thumbnails: [{ key: thumbnail(2) }] },
    });
  });
});

describe("delete", () => {
  test("物理削除してすべてのサムネイルも削除し、存在しなければ NOT_FOUND", async () => {
    storage.keys.add(thumbnail(1));
    storage.keys.add(thumbnail(2));
    const product = await created({ id: ID, thumbnailKeys: [thumbnail(1), thumbnail(2)] });
    expect(await interactor.delete(product.id)).toEqual({ ok: true, data: null });
    expect(storage.keys.size).toBe(0);
    expect(await interactor.delete(product.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  test("サムネイルの削除に失敗しても削除自体は成功にする", async () => {
    storage.keys.add(thumbnail(1));
    const product = await created({ id: ID, thumbnailKeys: [thumbnail(1)] });
    storage.failDelete = true;
    expect(await interactor.delete(product.id)).toEqual({ ok: true, data: null });
    expect(repository.records).toEqual([]);
  });
});

describe("概要のメディアの削除", () => {
  test("編集では、保存した後に編集前と編集後の概要を渡す", async () => {
    const { id } = await created({ summary: "編集前" });
    await update(id, input({ summary: "編集後" }));
    expect(unusedMedia.calls).toEqual([{ before: "編集前", after: "編集後" }]);
  });

  test("削除では、削除した概要だけを渡す", async () => {
    const { id } = await created({ summary: "削除する概要" });
    await interactor.delete(id);
    expect(unusedMedia.calls).toEqual([{ before: "削除する概要", after: undefined }]);
  });

  test("保存・削除できなければ何もしない", async () => {
    const { id } = await created();
    await update(id, input({ summary: "" }));
    await update(id, input({ technologyIds: [MISSING_ID] }));
    await update(MISSING_ID, input());
    await interactor.delete(MISSING_ID);
    expect(unusedMedia.calls).toEqual([]);
  });
});
