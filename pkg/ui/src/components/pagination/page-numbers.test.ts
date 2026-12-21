import { describe, expect, test } from "bun:test";
import { pageNumbers, pageRange, showsPageLinks } from "./page-numbers";

describe("pageNumbers", () => {
  test("ページが少ないときはすべて並べる", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  test("離れたページは省略する", () => {
    expect(pageNumbers(1, 10)).toEqual([1, 2, 3, "gap", 10]);
    expect(pageNumbers(10, 10)).toEqual([1, "gap", 8, 9, 10]);
    expect(pageNumbers(6, 12)).toEqual([1, "gap", 4, 5, 6, 7, 8, "gap", 12]);
  });

  test("省略が 1 ページだけならページ番号を出す", () => {
    expect(pageNumbers(4, 10)).toEqual([1, 2, 3, 4, 5, 6, "gap", 10]);
    expect(pageNumbers(5, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test("前後の数を変えられる", () => {
    expect(pageNumbers(5, 9, 1)).toEqual([1, "gap", 4, 5, 6, "gap", 9]);
  });

  test("いまのページがとても大きくても、有効なページだけを返してすぐに終わる", () => {
    expect(pageNumbers(Number.MAX_SAFE_INTEGER, 2)).toEqual([1, 2]);
    expect(pageNumbers(Number.MAX_SAFE_INTEGER, 10)).toEqual([1, "gap", 10]);
  });

  test("ページがなければ空", () => {
    expect(pageNumbers(1, 0)).toEqual([]);
  });
});

describe("pageRange", () => {
  test("いまのページの範囲", () => {
    expect(pageRange(1, 20, 45)).toEqual({ from: 1, to: 20 });
    expect(pageRange(3, 20, 45)).toEqual({ from: 41, to: 45 });
  });

  test("0 件・範囲外", () => {
    expect(pageRange(1, 20, 0)).toEqual({ from: 0, to: 0 });
    expect(pageRange(5, 20, 45)).toEqual({ from: 45, to: 45 });
  });
});

describe("showsPageLinks", () => {
  test("2 ページ以上なら出す", () => {
    expect(showsPageLinks(1, 2)).toBe(true);
  });

  test("1 ページだけなら出さない", () => {
    expect(showsPageLinks(1, 1)).toBe(false);
  });

  test("いまのページが範囲外なら、1 ページだけでも出す (残っているページへ戻れるようにする)", () => {
    expect(showsPageLinks(2, 1)).toBe(true);
    expect(pageNumbers(2, 1)).toEqual([1]);
  });
});
