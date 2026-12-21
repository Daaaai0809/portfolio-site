import { describe, expect, test } from "bun:test";
import { splitSortParam, toListSortParams, toSortValue } from "./list-sort";

describe("splitSortParam", () => {
  test("sort に順序が付いていればそれを使う", () => {
    expect(splitSortParam("views:desc", "asc")).toEqual({ sort: "views", order: "desc" });
    expect(splitSortParam("publishedAt:asc", undefined)).toEqual({
      sort: "publishedAt",
      order: "asc",
    });
  });

  test("付いていなければ order を使う", () => {
    expect(splitSortParam("updatedAt", "asc")).toEqual({ sort: "updatedAt", order: "asc" });
    expect(splitSortParam(undefined, undefined)).toEqual({ sort: undefined, order: undefined });
  });
});

describe("toSortValue", () => {
  test("選択肢の値にする", () => {
    expect(toSortValue("views", "desc")).toBe("views:desc");
  });
});

describe("toListSortParams", () => {
  test("選択肢にある並び順はそのまま", () => {
    expect(toListSortParams("views:desc", undefined)).toEqual({ sort: "views", order: "desc" });
    expect(toListSortParams("publishedAt", "asc")).toEqual({ sort: "publishedAt", order: "asc" });
    // NOTE: 順序を省くと既定 (降順) として選択肢と照らす
    expect(toListSortParams("updatedAt", undefined)).toEqual({
      sort: "updatedAt",
      order: undefined,
    });
    expect(toListSortParams(undefined, undefined)).toEqual({ sort: undefined, order: undefined });
  });

  test("選択肢にない組み合わせは既定にする", () => {
    expect(toListSortParams("views", "asc")).toEqual({ sort: undefined, order: undefined });
    expect(toListSortParams("updatedAt:asc", undefined)).toEqual({
      sort: undefined,
      order: undefined,
    });
    expect(toListSortParams("title:desc", undefined)).toEqual({
      sort: undefined,
      order: undefined,
    });
  });
});
