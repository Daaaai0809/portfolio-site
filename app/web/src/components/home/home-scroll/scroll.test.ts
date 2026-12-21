import { describe, expect, test } from "bun:test";
import { decideHomeScroll, keyToDirection, swipeDirection } from "./scroll";

const careerTop = 800;
const none = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };

describe("decideHomeScroll", () => {
  test("プロフィールの最上部で下方向なら経歴へ", () => {
    expect(decideHomeScroll(0, careerTop, "down")).toBe("career");
  });

  test("プロフィールの途中 (経歴の最上部より上) で下方向なら経歴へ", () => {
    expect(decideHomeScroll(400, careerTop, "down")).toBe("career");
  });

  test("経歴の最上部で上方向ならプロフィールへ", () => {
    expect(decideHomeScroll(careerTop, careerTop, "up")).toBe("profile");
    expect(decideHomeScroll(careerTop + 1.5, careerTop, "up")).toBe("profile");
  });

  test("経歴の最上部で下方向は通常のスクロール", () => {
    expect(decideHomeScroll(careerTop, careerTop, "down")).toBeUndefined();
  });

  test("経歴より下では通常のスクロール", () => {
    expect(decideHomeScroll(careerTop + 200, careerTop, "up")).toBeUndefined();
    expect(decideHomeScroll(careerTop + 200, careerTop, "down")).toBeUndefined();
  });

  test("プロフィールで上方向は通常のスクロール", () => {
    expect(decideHomeScroll(0, careerTop, "up")).toBeUndefined();
  });
});

describe("keyToDirection", () => {
  test("下方向のキー", () => {
    expect(keyToDirection("ArrowDown", none)).toBe("down");
    expect(keyToDirection("PageDown", none)).toBe("down");
    expect(keyToDirection(" ", none)).toBe("down");
  });

  test("上方向のキー", () => {
    expect(keyToDirection("ArrowUp", none)).toBe("up");
    expect(keyToDirection("PageUp", none)).toBe("up");
    expect(keyToDirection(" ", { ...none, shiftKey: true })).toBe("up");
  });

  test("修飾キー付き・関係ないキーは対象外", () => {
    expect(keyToDirection("ArrowDown", { ...none, metaKey: true })).toBeUndefined();
    expect(keyToDirection("Home", none)).toBeUndefined();
    expect(keyToDirection("a", none)).toBeUndefined();
  });
});

describe("swipeDirection", () => {
  const start = { x: 100, y: 300 };

  test("移動が小さいうちは決めない", () => {
    expect(swipeDirection(start, { x: 102, y: 297 })).toBeUndefined();
  });

  test("指を上に動かすと下方向、下に動かすと上方向", () => {
    expect(swipeDirection(start, { x: 100, y: 290 })).toBe("down");
    expect(swipeDirection(start, { x: 100, y: 310 })).toBe("up");
  });

  test("横方向の移動が大きいときは horizontal", () => {
    expect(swipeDirection(start, { x: 80, y: 295 })).toBe("horizontal");
  });
});
