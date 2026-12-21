import { describe, expect, test } from "bun:test";
import { parseListQuery, toListQuery } from "./blogParams";

const TAG_A = "0193b2c4-0000-7000-8000-000000000001";
const TAG_B = "0193b2c4-0000-7000-8000-000000000002";

describe("toListQuery", () => {
  test("URL クエリの名前を検索条件にする (q はキーワード、tag は複数)", () => {
    const params = new URLSearchParams(
      `q=void&tag=${TAG_A}&tag=${TAG_B}&page=2&perPage=50&sort=views&order=asc&status=draft`,
    );
    expect(toListQuery(params)).toEqual({
      keyword: "void",
      tagIds: [TAG_A, TAG_B],
      page: "2",
      perPage: "50",
      sort: "views",
      order: "asc",
    });
  });
});

describe("toListQuery (並び順のセレクトボックス)", () => {
  test("sort=<並び順>:<順序> を並び順と順序に分ける", () => {
    const query = toListQuery(new URLSearchParams("sort=views:desc&order=asc"));
    expect([query.sort, query.order]).toEqual(["views", "desc"]);
  });
});

describe("parseListQuery", () => {
  test("省略・不正な値は既定値にする", () => {
    expect(parseListQuery(new URLSearchParams("q=&tag=x&page=0&perPage=30&sort=title"))).toEqual({
      keyword: undefined,
      tagIds: [],
      status: undefined,
      page: 1,
      perPage: 20,
      sort: "publishedAt",
      order: "desc",
    });
  });
});
