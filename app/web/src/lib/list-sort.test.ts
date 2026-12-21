import { describe, expect, test } from "bun:test";
import { splitSortParam, toSortValue } from "./list-sort";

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
