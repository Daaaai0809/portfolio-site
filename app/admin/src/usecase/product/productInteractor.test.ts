import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import { Product, type ProductContent } from "../../domain/product/product";
import type { IProductRepository } from "../../domain/product/productRepository";
import type { IStorage, StoredFile, StreamedFile } from "../../domain/storage/storage";
import { type ProductFormInput, ProductInteractor } from ".";

// NOTE: Infra (web の AdminService を呼ぶ repository・storage) はメモリ上のモックにする

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TS = "0193b2c4-0000-7000-8000-0000000000a1";
const AT = new Date("2026-12-01T00:00:00.000Z");
const OLD_KEY = "products/old.png";
const NEW_KEY = "products/new.png";
const THUMBNAIL = { contentType: "image/png", data: new ArrayBuffer(4) };

const product = (content: Partial<ProductContent> = {}) =>
  new Product({
    id: ID,
    title: content.title ?? "Portfolio",
    summary: content.summary ?? "# 概要",
    thumbnailKey: content.thumbnailKey ?? null,
    thumbnailUrl: content.thumbnailKey
      ? `https://example.com/assets/${content.thumbnailKey}`
      : null,
    status: content.status ?? "draft",
    publishedAt: null,
    views: 0,
    technologies: (content.technologyIds ?? [TS]).map((id) => ({
      id,
      name: id === TS ? "TypeScript" : "?",
      iconUrl: "/images/default-icon.svg",
    })),
    createdAt: AT,
    updatedAt: AT,
  });

const form = (input: Partial<ProductFormInput> = {}): ProductFormInput => ({
  title: "Portfolio",
  summary: "# 概要",
  status: "published",
  technologyIds: [TS],
  newTechnologyNames: [],
  thumbnail: null,
  removeThumbnail: false,
  ...input,
});

type Options = {
  stored?: Product;
  saveResult?: Result<{ key: string; url: string }>;
  createResult?: Result<Product>;
  updateResult?: Result<Product>;
};

const setup = ({ stored = product(), saveResult, createResult, updateResult }: Options = {}) => {
  const saved: StoredFile[] = [];
  const streamed: StreamedFile[] = [];
  const deleted: string[] = [];
  const created: ProductContent[] = [];
  const updated: ProductContent[] = [];
  const storage: IStorage = {
    async save(file) {
      saved.push(file);
      return saveResult ?? ok({ key: NEW_KEY, url: `https://example.com/assets/${NEW_KEY}` });
    },
    async saveStream(file) {
      streamed.push(file);
      return ok({ key: "products/m.png", url: "https://example.com/assets/products/m.png" });
    },
    async delete(key) {
      deleted.push(key);
      return ok(null);
    },
  };
  const repository: IProductRepository = {
    search: async () => ok({ items: [stored], page: 1, perPage: 20, total: 1, totalPages: 1 }),
    findById: async (id) =>
      id === stored.id
        ? ok(product(stored.content))
        : err(appError("NOT_FOUND", "Product が見つかりません")),
    create: async (content) => {
      created.push(content);
      return createResult ?? ok(product(content));
    },
    update: async (value) => {
      updated.push(value.content);
      return updateResult ?? ok(product(value.content));
    },
    delete: async () => ok(null),
  };
  const linkCards: ILinkCardRepository = {
    findByUrls: async (urls) => ok(Object.fromEntries(urls.map((url) => [url, { url }]))),
  };
  return {
    interactor: new ProductInteractor(repository, linkCards, storage),
    saved,
    streamed,
    deleted,
    created,
    updated,
  };
};

describe("ProductInteractor", () => {
  test("一覧は概要を含めず、日時を ISO 8601 にする", async () => {
    const { interactor } = setup();
    const result = await interactor.list({});
    expect(result.ok && result.data.items[0]).toEqual({
      id: ID,
      title: "Portfolio",
      thumbnailKey: null,
      thumbnailUrl: null,
      status: "draft",
      publishedAt: null,
      views: 0,
      technologies: [{ id: TS, name: "TypeScript", iconUrl: "/images/default-icon.svg" }],
      createdAt: AT.toISOString(),
      updatedAt: AT.toISOString(),
    });
  });

  test("作成は入力を検証して保存し、新しい技術名も渡す。サムネイルを選んでいれば先に保存する", async () => {
    const { interactor, created, saved } = setup();
    const result = await interactor.create(
      form({ title: "  Portfolio ", thumbnail: THUMBNAIL, newTechnologyNames: ["Rust", " "] }),
    );
    expect(result.ok).toBe(true);
    expect(saved).toEqual([{ kind: "products", ...THUMBNAIL }]);
    expect(created).toEqual([
      {
        title: "Portfolio",
        summary: "# 概要",
        thumbnailKey: NEW_KEY,
        status: "published",
        technologyIds: [TS],
        newTechnologyNames: ["Rust"],
      },
    ]);
  });

  test("入力の誤りは画像を保存する前に返す", async () => {
    const { interactor, saved, created } = setup();
    const result = await interactor.create(form({ title: " ", summary: "", thumbnail: THUMBNAIL }));
    expect(result).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { title: [expect.any(String)] } },
    });
    expect(result.ok || result.error.fieldErrors?.summary).toBeTruthy();
    expect(saved).toEqual([]);
    expect(created).toEqual([]);
  });

  test("画像の保存のエラーはサムネイル欄のエラーにする", async () => {
    const { interactor, created } = setup({
      saveResult: err(
        appError("VALIDATION_ERROR", "形式", { contentType: ["対応していない形式"] }),
      ),
    });
    expect(await interactor.create(form({ thumbnail: THUMBNAIL }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { thumbnail: ["対応していない形式"] } },
    });
    expect(created).toEqual([]);
  });

  test("保存に失敗したら保存したサムネイルを消し、サムネイルのエラーはサムネイル欄に出す", async () => {
    const { interactor, deleted } = setup({
      createResult: err(
        appError("VALIDATION_ERROR", "使用技術", {
          technologyIds: ["選び直してください"],
          thumbnailKey: ["画像が見つかりません"],
        }),
      ),
    });
    expect(await interactor.create(form({ thumbnail: THUMBNAIL }))).toMatchObject({
      ok: false,
      error: {
        fieldErrors: {
          technologyIds: ["選び直してください"],
          thumbnail: ["画像が見つかりません"],
        },
      },
    });
    expect(deleted).toEqual([NEW_KEY]);
  });

  test("編集はサムネイルを選べば差し替え、removeThumbnail なら外し、どちらでもなければ残す", async () => {
    const stored = product({ thumbnailKey: OLD_KEY });
    const { interactor, updated } = setup({ stored });
    await interactor.update(ID, form({ thumbnail: THUMBNAIL, removeThumbnail: true }));
    await interactor.update(ID, form({ removeThumbnail: true }));
    await interactor.update(ID, form());
    expect(updated.map((content) => content.thumbnailKey)).toEqual([NEW_KEY, null, OLD_KEY]);
  });

  test("編集で存在しなければ NOT_FOUND (画像は保存しない)、保存に失敗したら保存した画像を消す", async () => {
    const missing = setup();
    expect(
      await missing.interactor.update(
        "0193b2c4-0000-7000-8000-000000000000",
        form({ thumbnail: THUMBNAIL }),
      ),
    ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(missing.saved).toEqual([]);

    const failure = setup({ updateResult: err(appError("INTERNAL_ERROR", "失敗")) });
    expect((await failure.interactor.update(ID, form({ thumbnail: THUMBNAIL }))).ok).toBe(false);
    expect(failure.deleted).toEqual([NEW_KEY]);
  });

  test("リンクカードは URL が無ければ保存先を呼ばない", async () => {
    const { interactor } = setup();
    expect(await interactor.linkCards([])).toEqual(ok({}));
    expect(await interactor.linkCards(["https://example.com"])).toEqual(
      ok({ "https://example.com": { url: "https://example.com" } }),
    );
  });

  test("メディアは種別 products で保存し、形式の誤りは保存先を呼ばずに返す", async () => {
    const { interactor, streamed } = setup();
    const stream = () => new Blob([new Uint8Array(4)]).stream();
    expect(
      await interactor.uploadMedia({ contentType: "video/mp4", size: 4, data: stream() }),
    ).toEqual(ok({ url: "https://example.com/assets/products/m.png" }));
    expect(streamed.map((file) => file.kind)).toEqual(["products"]);
    expect(
      (await interactor.uploadMedia({ contentType: "text/plain", size: 4, data: stream() })).ok,
    ).toBe(false);
    expect(streamed).toHaveLength(1);
  });
});
