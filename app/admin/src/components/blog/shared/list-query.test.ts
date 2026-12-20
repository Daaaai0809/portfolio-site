import { describe, expect, test } from "bun:test";
import { splitDateTime } from "./format";
import { DEFAULT_LIST_STATE, toListHref } from "./list-query";

describe("toListHref", () => {
  test("既定の検索条件は URL に含めない", () => {
    expect(toListHref(DEFAULT_LIST_STATE)).toBe("/blogs");
  });

  test("指定した条件をクエリにする (タグは複数の tag)", () => {
    expect(
      toListHref({
        ...DEFAULT_LIST_STATE,
        keyword: "Cloudflare Workers",
        tagIds: ["a", "b"],
        status: "draft",
        sort: "views",
        order: "asc",
        perPage: 50,
        page: 3,
      }),
    ).toBe(
      "/blogs?keyword=Cloudflare+Workers&tag=a&tag=b&status=draft&sort=views&order=asc&perPage=50&page=3",
    );
  });
});

describe("splitDateTime", () => {
  test("日本時間の日付と時刻に分ける", () => {
    expect(splitDateTime("2026-12-31T15:05:00.000Z")).toEqual({
      date: "2027/01/01",
      time: "00:05",
    });
  });
});
