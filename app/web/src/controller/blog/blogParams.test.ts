import { describe, expect, test } from "bun:test";
import { parseListQuery, toListQuery } from "./blogParams";

const TAG_A = "0193b2c4-0000-7000-8000-000000000001";
const TAG_B = "0193b2c4-0000-7000-8000-000000000002";

describe("toListQuery", () => {
  test("URL クエリの名前を検索条件にする (q はキーワード、tag は複数)", () => {
    const params = new URLSearchParams(
      `q=void&tag=${TAG_A}&tag=${TAG_B}&page=2&perPage=50&sort=publishedAt&order=asc&status=draft`,
    );
    expect(toListQuery(params)).toEqual({
      keyword: "void",
      tagIds: [TAG_A, TAG_B],
      page: "2",
      perPage: "50",
      sort: "publishedAt",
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

describe("toListQuery (選択肢にない並び順)", () => {
  test("選択肢にない組み合わせは既定 (投稿日の新しい順) にする", () => {
    for (const query of ["sort=views&order=asc", "sort=updatedAt:asc", "sort=title"]) {
      const parsed = parseListQuery(new URLSearchParams(query));
      expect([parsed.sort, parsed.order]).toEqual(["publishedAt", "desc"]);
    }
  });

  test("選択肢にある組み合わせはそのまま (order の省略は降順)", () => {
    const parsed = parseListQuery(new URLSearchParams("sort=views"));
    expect([parsed.sort, parsed.order]).toEqual(["views", "desc"]);
    const asc = parseListQuery(new URLSearchParams("sort=publishedAt&order=asc"));
    expect([asc.sort, asc.order]).toEqual(["publishedAt", "asc"]);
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
