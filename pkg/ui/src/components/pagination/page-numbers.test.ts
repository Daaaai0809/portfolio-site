import { describe, expect, test } from "bun:test";
import { pageNumbers, pageRange } from "./page-numbers";

describe("pageNumbers", () => {
  test("ページが少なければすべて出す", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  test("先頭・末尾といまのページの前後 2 つを出し、間を省略する", () => {
    expect(pageNumbers(10, 20)).toEqual([1, "gap", 8, 9, 10, 11, 12, "gap", 20]);
    expect(pageNumbers(1, 20)).toEqual([1, 2, 3, "gap", 20]);
    expect(pageNumbers(20, 20)).toEqual([1, "gap", 18, 19, 20]);
  });

  test("1 つだけ飛ぶところは省略せず番号を出す", () => {
    expect(pageNumbers(5, 10)).toEqual([1, 2, 3, 4, 5, 6, 7, "gap", 10]);
  });

  test("範囲外のページは丸める", () => {
    expect(pageNumbers(99, 3)).toEqual([1, 2, 3]);
    expect(pageNumbers(0, 0)).toEqual([1]);
  });
});

describe("pageRange", () => {
  test("表示中の件数の範囲を返す", () => {
    expect(pageRange({ page: 1, perPage: 20, total: 45 })).toEqual({ from: 1, to: 20 });
    expect(pageRange({ page: 3, perPage: 20, total: 45 })).toEqual({ from: 41, to: 45 });
  });

  test("0 件なら 0", () => {
    expect(pageRange({ page: 1, perPage: 20, total: 0 })).toEqual({ from: 0, to: 0 });
  });
});
