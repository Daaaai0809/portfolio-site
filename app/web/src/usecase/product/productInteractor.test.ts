import "reflect-metadata";
import { beforeEach, describe, expect, test } from "bun:test";
import {
  type NewProduct,
  Product,
  type ProductProps,
  type ProductTechnology,
  type TechnologyToRegister,
  UnknownTechnologyError,
} from "../../domain/product/product";
import type {
  IProductRepository,
  ProductFilter,
  ProductSearchCondition,
} from "../../domain/product/productRepository";
import type { IStorage } from "../../domain/storage/storage";
import { DEFAULT_ICON_PATH } from "../../domain/technology/technology";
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
      thumbnailKey: product.thumbnailKey,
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
  async update(product: Product, register: TechnologyToRegister[]) {
    const record = this.records.find((r) => r.id === product.id);
    if (!record) return undefined;
    Object.assign(record, {
      title: product.title,
      summary: product.summary,
      thumbnailKey: product.thumbnailKey,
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
  async existsByThumbnailKey(thumbnailKey: string) {
    return this.records.some((r) => r.thumbnailKey === thumbnailKey);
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

const thumbnail = (n: number) =>
  `products/0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}.png`;

let repository: InMemoryProductRepository;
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

beforeEach(() => {
  repository = new InMemoryProductRepository();
  storage = new InMemoryStorage();
  interactor = new ProductInteractor(repository, storage);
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
      thumbnailKey: null,
      thumbnailUrl: null,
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

  test("サムネイルを設定すると配信 URL を返す。画像が無ければ VALIDATION_ERROR", async () => {
    expect(await interactor.create(input({ thumbnailKey: thumbnail(1) }))).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { thumbnailKey: [expect.any(String)] } },
    });
    storage.keys.add(thumbnail(1));
    expect(await created({ thumbnailKey: thumbnail(1) })).toMatchObject({
      thumbnailKey: thumbnail(1),
      thumbnailUrl: `https://cdn.example.com/${thumbnail(1)}`,
    });
  });

  test("ほかの種別の画像のキーはサムネイルに受け付けない", async () => {
    const result = await interactor.create(
      input({ thumbnailKey: "careers/0193b2c4-0000-7000-8000-000000000001.png" }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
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
    const result = await interactor.update(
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
    await interactor.update(product.id, input({ status: "draft" }));
    const republished = await interactor.update(product.id, input({ status: "published" }));
    expect(republished).toMatchObject({ ok: true, data: { publishedAt: product.publishedAt } });
  });

  test("サムネイルを差し替え・削除したら古い画像を削除し、同じなら残す", async () => {
    storage.keys.add(thumbnail(1));
    const product = await created({ thumbnailKey: thumbnail(1) });
    await interactor.update(product.id, input({ thumbnailKey: thumbnail(1) }));
    expect(storage.keys.has(thumbnail(1))).toBe(true);

    storage.keys.add(thumbnail(2));
    expect(
      await interactor.update(product.id, input({ thumbnailKey: thumbnail(2) })),
    ).toMatchObject({ ok: true, data: { thumbnailKey: thumbnail(2) } });
    expect(storage.keys.has(thumbnail(1))).toBe(false);

    expect(await interactor.update(product.id, input({ thumbnailKey: null }))).toMatchObject({
      ok: true,
      data: { thumbnailKey: null, thumbnailUrl: null },
    });
    expect(storage.keys.has(thumbnail(2))).toBe(false);
  });

  test("ほかの Product が使っているサムネイルは削除しない", async () => {
    storage.keys.add(thumbnail(1));
    const a = await created({ thumbnailKey: thumbnail(1) });
    await created({ thumbnailKey: thumbnail(1) });
    await interactor.update(a.id, input({ thumbnailKey: null }));
    expect(storage.keys.has(thumbnail(1))).toBe(true);
  });

  test("新しいサムネイルの画像が無ければ VALIDATION_ERROR (何も変えない)", async () => {
    const product = await created({ title: "元のタイトル" });
    expect(
      await interactor.update(product.id, input({ title: "新", thumbnailKey: thumbnail(2) })),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    expect(repository.records[0]?.title).toBe("元のタイトル");
  });

  test("存在しなければ NOT_FOUND、存在しない使用技術なら VALIDATION_ERROR (サムネイルは消さない)", async () => {
    expect(await interactor.update(MISSING_ID, input())).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    storage.keys.add(thumbnail(1));
    const product = await created({ thumbnailKey: thumbnail(1) });
    expect(
      await interactor.update(
        product.id,
        input({ technologyIds: [MISSING_ID], thumbnailKey: null }),
      ),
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
    await created({ technologyIds: [GO], thumbnailKey: thumbnail(1) });
    const result = await interactor.list({}, { includeDrafts: false });
    if (!result.ok) throw new Error("failed");
    const [item] = result.data.items;
    expect(item).not.toHaveProperty("summary");
    expect(item).toMatchObject({
      thumbnailUrl: `https://cdn.example.com/${thumbnail(1)}`,
      technologies: [{ name: "Go", iconUrl: DEFAULT_ICON_PATH }],
    });
  });
});

describe("delete", () => {
  test("物理削除してサムネイルも削除し、存在しなければ NOT_FOUND", async () => {
    storage.keys.add(thumbnail(1));
    const product = await created({ thumbnailKey: thumbnail(1) });
    expect(await interactor.delete(product.id)).toEqual({ ok: true, data: null });
    expect(storage.keys.has(thumbnail(1))).toBe(false);
    expect(await interactor.delete(product.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  test("サムネイルの削除に失敗しても削除自体は成功にする", async () => {
    storage.keys.add(thumbnail(1));
    const product = await created({ thumbnailKey: thumbnail(1) });
    storage.failDelete = true;
    expect(await interactor.delete(product.id)).toEqual({ ok: true, data: null });
    expect(repository.records).toEqual([]);
  });
});
