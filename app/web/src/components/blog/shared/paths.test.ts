import { describe, expect, test } from "bun:test";
import { type BlogListState, blogListHref, blogPath, tagHref } from "./paths";

const TAG_A = "0193b2c4-0000-7000-8000-000000000001";
const TAG_B = "0193b2c4-0000-7000-8000-000000000002";

const DEFAULT: BlogListState = {
  keyword: undefined,
  tagIds: [],
  page: 1,
  perPage: 20,
  sort: "publishedAt",
  order: "desc",
};

describe("blogListHref", () => {
  test("既定値の条件は URL に含めない", () => {
    expect(blogListHref(DEFAULT)).toBe("/blog");
  });

  test("既定値でない条件を URL クエリにする", () => {
    expect(
      blogListHref({
        keyword: "void react",
        tagIds: [TAG_A, TAG_B],
        page: 3,
        perPage: 50,
        sort: "views",
        order: "asc",
      }),
    ).toBe(`/blog?q=void+react&tag=${TAG_A}&tag=${TAG_B}&sort=views&order=asc&perPage=50&page=3`);
  });
});

describe("tagHref / blogPath", () => {
  test("タグ 1 つで絞り込んだ一覧と、記事のパス", () => {
    expect(tagHref(TAG_A)).toBe(`/blog?tag=${TAG_A}`);
    expect(blogPath(TAG_A)).toBe(`/blog/${TAG_A}`);
  });
});
