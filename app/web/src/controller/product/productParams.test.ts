import { describe, expect, test } from "bun:test";
import { parseListQuery, productListHref, toListQuery } from "./productParams";

const ID_A = "01936f1e-8a3b-7c4d-9e5f-0a1b2c3d4e5f";
const ID_B = "01936f1e-8a3b-7c4d-9e5f-0a1b2c3d4e60";

describe("toListQuery", () => {
  test("公開サイトの URL クエリの名前 (q / tech) を検索条件にする", () => {
    const params = new URLSearchParams(
      `q=void&tech=${ID_A}&tech=${ID_B}&page=2&perPage=50&sort=publishedAt&order=asc`,
    );
    expect(toListQuery(params)).toEqual({
      keyword: "void",
      technologyIds: [ID_A, ID_B],
      page: "2",
      perPage: "50",
      sort: "publishedAt",
      order: "asc",
    });
  });
});

describe("parseListQuery", () => {
  test("省略・不正な値は既定値にする", () => {
    expect(
      parseListQuery(new URLSearchParams("q=%20&tech=x&page=-1&perPage=7&sort=title&order=up")),
    ).toEqual({
      keyword: undefined,
      technologyIds: [],
      status: undefined,
      page: 1,
      perPage: 20,
      sort: "publishedAt",
      order: "desc",
    });
  });
});

describe("productListHref", () => {
  const defaults = {
    keyword: undefined,
    technologyIds: [],
    page: 1,
    perPage: 20,
    sort: "publishedAt",
    order: "desc",
  } as const;

  test("既定値だけなら /products", () => {
    expect(productListHref(defaults)).toBe("/products");
  });

  test("既定値でない条件を URL クエリにする", () => {
    expect(
      productListHref({
        keyword: "void react",
        technologyIds: [ID_A, ID_B],
        page: 3,
        perPage: 50,
        sort: "views",
        order: "asc",
      }),
    ).toBe(
      `/products?q=void+react&tech=${ID_A}&tech=${ID_B}&sort=views&order=asc&perPage=50&page=3`,
    );
  });

  test("URL クエリから戻すと同じ条件になる", () => {
    const state = { ...defaults, keyword: "a&b", technologyIds: [ID_A], page: 2 };
    const href = productListHref(state);
    const { status: _status, ...parsed } = parseListQuery(
      new URL(href, "https://example.com").searchParams,
    );
    expect(parsed).toEqual(state);
  });
});

describe("並び順のセレクトボックスの値", () => {
  test("sort=<並び順>:<順序> を並び順と順序に分ける", () => {
    const { sort, order } = parseListQuery(new URLSearchParams("sort=views:desc&order=asc"));
    expect({ sort, order }).toEqual({ sort: "views", order: "desc" });
  });

  test("不正な値は既定値にする", () => {
    const { sort, order } = parseListQuery(new URLSearchParams("sort=title:up"));
    expect({ sort, order }).toEqual({ sort: "publishedAt", order: "desc" });
  });
});

test("選択肢にない並び順の組み合わせは既定にする", () => {
  const { sort, order } = parseListQuery(new URLSearchParams("sort=views&order=asc"));
  expect({ sort, order }).toEqual({ sort: "publishedAt", order: "desc" });
});
