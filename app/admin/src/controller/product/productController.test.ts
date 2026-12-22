import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type {
  IProductInteractor,
  ProductFormInput,
  ProductListQuery,
  ProductOutput,
} from "../../usecase/product";
import { ProductController } from "./productController";
import { parseListQuery, toListQuery } from "./productParams";

// NOTE: Usecase はモックにし、入力の変換と例外の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TS = "0193b2c4-0000-7000-8000-0000000000a1";

const OUTPUT: ProductOutput = {
  id: ID,
  title: "Portfolio",
  thumbnailUrl: "https://assets.example.com/a.png",
  status: "published",
  publishedAt: "2026-01-01T00:00:00.000Z",
  views: 3,
  technologies: [{ id: TS, name: "TypeScript", iconUrl: "/images/default-icon.svg" }],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  summary: "# 概要",
  thumbnails: [{ id: "t1", url: "https://assets.example.com/a.png" }],
};

const setup = (overrides: Partial<IProductInteractor> = {}) => {
  const inputs: ProductFormInput[] = [];
  const queries: ProductListQuery[] = [];
  const media: Parameters<IProductInteractor["uploadMedia"]>[0][] = [];
  const interactor: IProductInteractor = {
    list: async (query) => {
      queries.push(query);
      return ok({ items: [], page: 1, perPage: 20, total: 0, totalPages: 1 });
    },
    get: async () => ok(OUTPUT),
    create: async (input) => {
      inputs.push(input);
      return ok(OUTPUT);
    },
    update: async (_id, input) => {
      inputs.push(input);
      return ok(OUTPUT);
    },
    delete: async () => ok(null),
    deleteThumbnail: async () => ok(null),
    linkCards: async () => ok({}),
    uploadMedia: async (input) => {
      media.push(input);
      return ok({ url: "https://assets.example.com/products/x.png" });
    },
    ...overrides,
  };
  return { controller: new ProductController(interactor), inputs, queries, media };
};

describe("ProductController", () => {
  test("Usecase の出力を API のレスポンスにして返す", async () => {
    const { summary: _, thumbnails: __, ...summaryOutput } = OUTPUT;
    const page = { items: [summaryOutput], page: 1, perPage: 20 as const, total: 1, totalPages: 1 };
    const { controller } = setup({ list: async () => ok(page) });
    expect(await controller.list(new URLSearchParams())).toEqual(ok(page));
    expect(await controller.get(ID)).toEqual(ok(OUTPUT));
    expect(await controller.create(new FormData())).toEqual(ok(OUTPUT));
    expect(await controller.update(ID, new FormData())).toEqual(ok(OUTPUT));
    expect(await controller.delete(ID)).toEqual(ok(null));
    expect(await controller.deleteThumbnail(ID, "t1")).toEqual(ok(null));
    expect(await controller.linkCards({ urls: [] })).toEqual(ok({}));
  });

  test("フォームを Usecase の入力にする (使用技術は複数。サムネイルは登録済みの ID と画像を並べた順に受け取る)", async () => {
    const { controller, inputs } = setup();
    const form = new FormData();
    form.append("title", "Portfolio");
    form.append("summary", "# 概要");
    form.append("status", "published");
    form.append("technologyIds", TS);
    form.append("technologyIds", "b");
    form.append("newTechnologyNames", "Rust");
    form.append("thumbnails", "t2");
    form.append("thumbnails", new File([new Uint8Array([1, 2])], "a.png", { type: "image/png" }));
    form.append("thumbnails", "t1");
    await controller.create(form);

    const empty = new FormData();
    empty.append("thumbnails", new File([], ""));
    empty.append("thumbnails", "");
    await controller.update(ID, empty);

    expect(inputs[0]).toMatchObject({
      title: "Portfolio",
      summary: "# 概要",
      status: "published",
      technologyIds: [TS, "b"],
      newTechnologyNames: ["Rust"],
      thumbnails: [
        { id: "t2" },
        { contentType: "image/png", data: new Uint8Array([1, 2]).buffer },
        { id: "t1" },
      ],
    });
    expect(inputs[1]).toEqual({
      title: "",
      summary: "",
      status: "",
      technologyIds: [],
      newTechnologyNames: [],
      thumbnails: [],
    });
  });

  test("一覧の URL クエリを検索条件にする (使用技術は複数の technology)", async () => {
    const { controller, queries } = setup();
    const params = new URLSearchParams(
      `keyword=web&technology=${TS}&technology=x&status=draft&page=2&perPage=50&sort=views&order=asc`,
    );
    await controller.list(params);
    expect(queries).toEqual([toListQuery(params)]);
    expect(parseListQuery(params)).toEqual({
      keyword: "web",
      technologyIds: [TS],
      status: "draft",
      page: 2,
      perPage: 50,
      sort: "views",
      order: "asc",
    });
  });

  test("メディアはサイズが分からなければ Usecase を呼ばずにエラーを返す", async () => {
    const { controller, media } = setup();
    const result = await controller.uploadMedia({
      contentType: "image/png; charset=binary",
      contentLength: null,
      body: new Blob([new Uint8Array(4)]).stream(),
    });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    await controller.uploadMedia({
      contentType: "Image/PNG; charset=binary",
      contentLength: "4",
      body: new Blob([new Uint8Array(4)]).stream(),
    });
    expect(media.map(({ contentType, size }) => ({ contentType, size }))).toEqual([
      { contentType: "image/png", size: 4 },
    ]);
  });

  test("想定外の例外は INTERNAL_ERROR", async () => {
    const { controller } = setup({
      get: async () => {
        throw new Error("失敗");
      },
    });
    expect(await controller.get(ID)).toMatchObject({
      ok: false,
      error: { code: "INTERNAL_ERROR" },
    });
  });
});
