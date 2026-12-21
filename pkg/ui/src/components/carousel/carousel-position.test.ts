import { describe, expect, test } from "bun:test";
import { moveBy, normalizeOffset, offsetsFor, shortestDelta } from "./carousel-position";

describe("offsetsFor", () => {
  test("5 件は中央の前後に 2 つずつ置く", () => {
    expect(offsetsFor(0, 5, 1)).toEqual([0, 1, 2, -2, -1]);
    expect(offsetsFor(4, 5, 1)).toEqual([1, 2, -2, -1, 0]);
  });

  test("偶数件の余りは移る向きの反対側に置く", () => {
    expect(offsetsFor(0, 4, 1)).toEqual([0, 1, -2, -1]);
    expect(offsetsFor(0, 4, -1)).toEqual([0, 1, 2, -1]);
    expect(offsetsFor(0, 2, -1)).toEqual([0, 1]);
  });

  test("1 件は中央だけ", () => {
    expect(offsetsFor(0, 1, 1)).toEqual([0]);
  });
});

describe("normalizeOffset", () => {
  test("要素数で割った余りを中央の前後に振り分ける", () => {
    expect(normalizeOffset(3, 5, 1)).toBe(-2);
    expect(normalizeOffset(-3, 5, -1)).toBe(2);
    expect(normalizeOffset(-6, 5, 1)).toBe(-1);
  });
});

describe("shortestDelta", () => {
  test("近い向きに移る", () => {
    expect(shortestDelta(0, 1, 5)).toBe(1);
    expect(shortestDelta(0, 4, 5)).toBe(-1);
    expect(shortestDelta(4, 0, 5)).toBe(1);
    expect(shortestDelta(1, 3, 5)).toBe(2);
    expect(shortestDelta(3, 1, 5)).toBe(-2);
  });

  test("前後どちらにも同じ距離なら次へ", () => {
    expect(shortestDelta(0, 2, 4)).toBe(2);
    expect(shortestDelta(1, 0, 2)).toBe(1);
  });
});

describe("moveBy", () => {
  test("5 件で次へ: 左の外にあった要素だけ右の外へ回り込む", () => {
    const move = moveBy([0, 1, 2, -2, -1], 1);
    expect(move.offsets).toEqual([-1, 0, 1, 2, -2]);
    // NOTE: 回り込む要素は移ったあとの位置 (2) の 1 つ先 (3) に置き直してから動かす
    expect(move.wrapFrom).toEqual([undefined, undefined, undefined, 3, undefined]);
  });

  test("5 件で前へ: 右の外にあった要素だけ左の外へ回り込む", () => {
    const move = moveBy([0, 1, 2, -2, -1], -1);
    expect(move.offsets).toEqual([1, 2, -2, -1, 0]);
    expect(move.wrapFrom).toEqual([undefined, undefined, -3, undefined, undefined]);
  });

  test("2 件で次へ続けて移ると、左に流れた要素は右から入ってくる", () => {
    const first = moveBy([0, 1], 1);
    expect(first.offsets).toEqual([-1, 0]);
    expect(first.wrapFrom).toEqual([undefined, undefined]);
    const second = moveBy(first.offsets, 1);
    expect(second.offsets).toEqual([0, -1]);
    expect(second.wrapFrom).toEqual([1, undefined]);
  });

  test("ドットで 2 つ先へ移ると、回り込む要素は右の外から入ってくる", () => {
    const move = moveBy([0, 1, 2, -2, -1], 2);
    expect(move.offsets).toEqual([-2, -1, 0, 1, 2]);
    expect(move.wrapFrom).toEqual([undefined, undefined, undefined, 3, 4]);
  });
});
