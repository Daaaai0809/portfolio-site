import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { BlogFormInput, BlogListQuery, BlogOutput, IBlogInteractor } from "../../usecase/blog";
import { BlogController } from "./blogController";
import { parseListQuery, toListQuery } from "./blogParams";

// NOTE: Usecase はモックにし、入力の変換と例外の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TAG = "0193b2c4-0000-7000-8000-0000000000a1";

const OUTPUT: BlogOutput = {
  id: ID,
  title: "タイトル",
  status: "published",
  publishedAt: "2026-01-01T00:00:00.000Z",
  views: 3,
  tags: [{ id: TAG, name: "TypeScript" }],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  body: "本文",
};

const setup = (overrides: Partial<IBlogInteractor> = {}) => {
  const inputs: BlogFormInput[] = [];
  const queries: BlogListQuery[] = [];
  const urls: string[][] = [];
  const media: Parameters<IBlogInteractor["uploadMedia"]>[0][] = [];
  const page = { items: [], page: 1, perPage: 20 as const, total: 0, totalPages: 1 };
  const interactor: IBlogInteractor = {
    list: async (query) => {
      queries.push(query);
      return ok(page);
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
    linkCards: async (value) => {
      urls.push(value);
      return ok({});
    },
    uploadMedia: async (input) => {
      media.push(input);
      return ok({ url: "https://assets.example.com/blogs/x.png" });
    },
    ...overrides,
  };
  return { controller: new BlogController(interactor), inputs, queries, urls, media };
};

describe("BlogController", () => {
  test("Usecase の出力を API のレスポンスにして返す", async () => {
    const { body: _, ...summary } = OUTPUT;
    const page = { items: [summary], page: 1, perPage: 20 as const, total: 1, totalPages: 1 };
    const { controller } = setup({ list: async () => ok(page) });
    const response = { ...OUTPUT, tags: [...OUTPUT.tags] };
    const { body: __, ...summaryResponse } = response;
    expect(await controller.list(new URLSearchParams())).toEqual(
      ok({ ...page, items: [summaryResponse] }),
    );
    expect(await controller.get(ID)).toEqual(ok(response));
    expect(await controller.create({})).toEqual(ok(response));
    expect(await controller.update(ID, {})).toEqual(ok(response));
    expect(await controller.delete(ID)).toEqual(ok(null));
    expect(await controller.linkCards({ urls: [] })).toEqual(ok({}));
  });

  test("本文を Usecase の入力にする (型の合わない値は空にする)", async () => {
    const { controller, inputs } = setup();
    await controller.create({ title: "t", body: "b", status: "published", tagIds: [TAG, 1] });
    await controller.update(ID, { title: 1, tagIds: "x" });
    await controller.create(null);
    expect(inputs).toEqual([
      { title: "t", body: "b", status: "published", tagIds: [TAG] },
      { title: "", body: "", status: "", tagIds: [] },
      { title: "", body: "", status: "", tagIds: [] },
    ]);
  });

  test("一覧は URL クエリを検索条件にする (タグは複数)", async () => {
    const { controller, queries } = setup();
    await controller.list(
      new URLSearchParams(
        `keyword=abc&tag=${TAG}&tag=x&status=draft&page=2&perPage=50&sort=views&order=asc`,
      ),
    );
    expect(queries).toEqual([
      {
        keyword: "abc",
        tagIds: [TAG, "x"],
        status: "draft",
        page: "2",
        perPage: "50",
        sort: "views",
        order: "asc",
      },
    ]);
  });

  test("リンクカードは本文の URL の文字列だけを渡す", async () => {
    const { controller, urls } = setup();
    await controller.linkCards({ urls: ["https://example.com/", 1] });
    await controller.linkCards(null);
    expect(urls).toEqual([["https://example.com/"], []]);
  });

  test("想定外の例外は INTERNAL_ERROR にする", async () => {
    const { controller } = setup({
      get: async () => {
        throw new Error("boom");
      },
    });
    const original = console.error;
    console.error = () => {};
    try {
      const result = await controller.get(ID);
      expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
    } finally {
      console.error = original;
    }
  });
});

describe("BlogController.uploadMedia", () => {
  test("ヘッダーの形式 (パラメーターは除く)・サイズと本文を Usecase に渡す", async () => {
    const { controller, media } = setup();
    const body = new ReadableStream<Uint8Array>();
    const result = await controller.uploadMedia({
      contentType: "Image/PNG; charset=binary",
      contentLength: "123",
      body,
    });
    expect(result).toEqual(ok({ url: "https://assets.example.com/blogs/x.png" }));
    expect(media).toEqual([{ contentType: "image/png", size: 123, data: body }]);
  });

  test("本文やサイズがなければ Usecase を呼ばずに断る", async () => {
    const { controller, media } = setup();
    const noLength = await controller.uploadMedia({
      contentType: "image/png",
      contentLength: null,
      body: new ReadableStream<Uint8Array>(),
    });
    expect(!noLength.ok && noLength.error.code).toBe("VALIDATION_ERROR");
    const noBody = await controller.uploadMedia({
      contentType: "image/png",
      contentLength: "1",
      body: null,
    });
    expect(!noBody.ok && noBody.error.code).toBe("VALIDATION_ERROR");
    expect(media).toEqual([]);
  });
});

describe("toListQuery / parseListQuery", () => {
  test("指定のない条件は undefined (タグは空) にする", () => {
    expect(toListQuery(new URLSearchParams())).toEqual({
      keyword: undefined,
      tagIds: [],
      status: undefined,
      page: undefined,
      perPage: undefined,
      sort: undefined,
      order: undefined,
    });
  });

  test("不正な値は既定値に丸め、ID の形式でないタグは除く", () => {
    expect(
      parseListQuery(new URLSearchParams(`tag=${TAG}&tag=x&status=foo&page=0&perPage=7&sort=bar`)),
    ).toEqual({
      keyword: undefined,
      tagIds: [TAG],
      status: undefined,
      page: 1,
      perPage: 20,
      sort: "publishedAt",
      order: "desc",
    });
  });
});
