import { describe, expect, test } from "bun:test";
import { DEFAULT_LIST_STATE, toListHref } from "./list-query";

describe("toListHref", () => {
  test("既定の検索条件は URL に含めない", () => {
    expect(toListHref(DEFAULT_LIST_STATE)).toBe("/products");
  });

  test("指定した条件をクエリにする (使用技術は複数の technology)", () => {
    expect(
      toListHref({
        ...DEFAULT_LIST_STATE,
        keyword: "Portfolio site",
        technologyIds: ["a", "b"],
        status: "draft",
        sort: "views",
        order: "asc",
        perPage: 50,
        page: 3,
      }),
    ).toBe(
      "/products?keyword=Portfolio+site&technology=a&technology=b&status=draft&sort=views&order=asc&perPage=50&page=3",
    );
  });
});
