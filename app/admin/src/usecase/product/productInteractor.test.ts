import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import {
  Product,
  type ProductContent,
  type ProductThumbnailFile,
} from "../../domain/product/product";
import type { IProductRepository } from "../../domain/product/productRepository";
import type { IStorage, StreamedFile } from "../../domain/storage/storage";
import { type ProductFormInput, ProductInteractor } from ".";

// NOTE: Infra (web の AdminService を呼ぶ repository・storage) はメモリ上のモックにする

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TS = "0193b2c4-0000-7000-8000-0000000000a1";
const AT = new Date("2026-12-01T00:00:00.000Z");
/** 登録済みのサムネイルのキー (ID は "id:<キー>") */
const OLD_KEYS = ["old1.png", "old2.png"];
const registered = (key: string) => ({ id: `id:${key}` });
const THUMBNAIL = { contentType: "image/png", data: new ArrayBuffer(4) };

const product = (content: Partial<ProductContent> = {}) =>
  new Product({
    id: ID,
    title: content.title ?? "Portfolio",
    summary: content.summary ?? "# 概要",
    thumbnailUrl: content.thumbnailKeys?.[0]
      ? `https://example.com/assets/${content.thumbnailKeys[0]}`
      : null,
    thumbnails: (content.thumbnailKeys ?? []).map((key) => ({
      ...registered(key),
      key,
      url: `https://example.com/assets/${key}`,
    })),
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
  thumbnails: [],
  ...input,
});

type Options = {
  stored?: Product;
  /** 何枚目の画像の保存を、どのエラーで失敗させるか */
  saveFailure?: { at: number; result: Result<{ key: string }> };
  createResult?: Result<Product>;
  updateResult?: Result<Product>;
};

const setup = ({ stored = product(), saveFailure, createResult, updateResult }: Options = {}) => {
  const saved: { productId: string; file: ProductThumbnailFile }[] = [];
  const createdIds: string[] = [];
  const streamed: StreamedFile[] = [];
  const deleted: string[] = [];
  const created: ProductContent[] = [];
  const updated: ProductContent[] = [];
  const storage: IStorage = {
    save: async () => ok({ key: "unused", url: "unused" }),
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
    create: async (id, content) => {
      createdIds.push(id);
      created.push(content);
      return createResult ?? ok(product(content));
    },
    update: async (value) => {
      updated.push(value.content);
      return updateResult ?? ok(product(value.content));
    },
    delete: async () => ok(null),
    saveThumbnail: async (productId, file) => {
      if (saveFailure && saved.length + 1 === saveFailure.at) return saveFailure.result;
      saved.push({ productId, file });
      return ok({ key: `new${saved.length}.png` });
    },
    deleteThumbnail: async (_id, thumbnailId) => {
      deleted.push(thumbnailId);
      return ok(null);
    },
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
    createdIds,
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
      thumbnailUrl: null,
      status: "draft",
      publishedAt: null,
      views: 0,
      technologies: [{ id: TS, name: "TypeScript", iconUrl: "/images/default-icon.svg" }],
      createdAt: AT.toISOString(),
      updatedAt: AT.toISOString(),
    });
  });

  test("作成は入力を検証して保存し、新しい技術名も渡す。サムネイルは作成する ID で先に保存する", async () => {
    const { interactor, created, createdIds, saved } = setup();
    const result = await interactor.create(
      form({
        title: "  Portfolio ",
        thumbnails: [THUMBNAIL, THUMBNAIL],
        newTechnologyNames: ["Rust", " "],
      }),
    );
    expect(result.ok).toBe(true);
    const [productId = ""] = createdIds;
    expect(productId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(saved).toEqual([
      { productId, file: THUMBNAIL },
      { productId, file: THUMBNAIL },
    ]);
    expect(created).toEqual([
      {
        title: "Portfolio",
        summary: "# 概要",
        thumbnailKeys: ["new1.png", "new2.png"],
        status: "published",
        technologyIds: [TS],
        newTechnologyNames: ["Rust"],
      },
    ]);
  });

  test("入力の誤りは画像を保存する前に返す", async () => {
    const { interactor, saved, created } = setup();
    const result = await interactor.create(
      form({ title: " ", summary: "", thumbnails: [THUMBNAIL] }),
    );
    expect(result).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR", fieldErrors: { title: [expect.any(String)] } },
    });
    expect(result.ok || result.error.fieldErrors?.summary).toBeTruthy();
    expect(saved).toEqual([]);
    expect(created).toEqual([]);
  });

  test("画像の保存のエラーは何枚目かを付けてサムネイル欄に出し、それまでに保存した画像を消す", async () => {
    const { interactor, created, deleted } = setup({
      saveFailure: {
        at: 2,
        result: err(appError("VALIDATION_ERROR", "形式", { contentType: ["対応していない形式"] })),
      },
    });
    expect(await interactor.create(form({ thumbnails: [THUMBNAIL, THUMBNAIL] }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { thumbnails: ["2 枚目: 対応していない形式"] } },
    });
    expect(created).toEqual([]);
    expect(deleted).toEqual(["new1.png"]);
  });

  test("6 枚以上なら画像を保存する前にエラーを返す", async () => {
    const { interactor, saved } = setup();
    const thumbnails = Array.from({ length: 6 }, () => THUMBNAIL);
    expect(await interactor.create(form({ thumbnails }))).toMatchObject({
      ok: false,
      error: { fieldErrors: { thumbnails: ["サムネイルは 5 枚まで登録できます"] } },
    });
    expect(saved).toEqual([]);
  });

  test("保存に失敗したら保存したサムネイルを消し、サムネイルのエラーはサムネイル欄に出す", async () => {
    const { interactor, deleted } = setup({
      createResult: err(
        appError("VALIDATION_ERROR", "使用技術", {
          technologyIds: ["選び直してください"],
          thumbnailKeys: ["画像が見つかりません"],
        }),
      ),
    });
    expect(await interactor.create(form({ thumbnails: [THUMBNAIL] }))).toMatchObject({
      ok: false,
      error: {
        fieldErrors: {
          technologyIds: ["選び直してください"],
          thumbnails: ["画像が見つかりません"],
        },
      },
    });
    expect(deleted).toEqual(["new1.png"]);
  });

  test("編集はサムネイルを渡した順に並べ替え、新しい画像を加える", async () => {
    const { interactor, updated, saved } = setup({ stored: product({ thumbnailKeys: OLD_KEYS }) });
    const result = await interactor.update(
      ID,
      form({ thumbnails: [registered("old2.png"), THUMBNAIL, registered("old1.png")] }),
    );
    expect(updated[0]?.thumbnailKeys).toEqual(["old2.png", "new1.png", "old1.png"]);
    expect(saved).toEqual([{ productId: ID, file: THUMBNAIL }]);
    // NOTE: キーは画面に返さない
    expect(result.ok && result.data.thumbnails[0]).toEqual({
      ...registered("old2.png"),
      url: "https://example.com/assets/old2.png",
    });
  });

  test("編集で登録済みのサムネイルが揃っていなければ、何も保存せずにエラーを返す", async () => {
    const { interactor, updated, saved } = setup({ stored: product({ thumbnailKeys: OLD_KEYS }) });
    for (const thumbnails of [
      [registered("old1.png"), THUMBNAIL],
      [registered("old1.png"), registered("deleted.png")],
      [registered("old1.png"), registered("old2.png"), registered("deleted.png")],
    ]) {
      expect(await interactor.update(ID, form({ thumbnails }))).toMatchObject({
        ok: false,
        error: { code: "VALIDATION_ERROR", fieldErrors: { thumbnails: [expect.any(String)] } },
      });
    }
    expect(updated).toEqual([]);
    expect(saved).toEqual([]);
  });

  test("編集で存在しなければ NOT_FOUND (画像は保存しない)、保存に失敗したら保存した画像だけを消す", async () => {
    const missing = setup();
    expect(
      await missing.interactor.update(
        "0193b2c4-0000-7000-8000-000000000000",
        form({ thumbnails: [THUMBNAIL] }),
      ),
    ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(missing.saved).toEqual([]);

    const failure = setup({
      stored: product({ thumbnailKeys: ["old1.png"] }),
      updateResult: err(appError("INTERNAL_ERROR", "失敗")),
    });
    const thumbnails = [registered("old1.png"), THUMBNAIL];
    expect((await failure.interactor.update(ID, form({ thumbnails }))).ok).toBe(false);
    expect(failure.deleted).toEqual(["new1.png"]);
  });

  test("サムネイルの削除は、ほかの項目を保存せずに 1 枚だけを削除する", async () => {
    const { interactor, deleted, updated } = setup();
    expect(await interactor.deleteThumbnail(ID, "t1")).toEqual(ok(null));
    expect(deleted).toEqual(["t1"]);
    expect(updated).toEqual([]);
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
