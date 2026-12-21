import { describe, expect, test } from "bun:test";
import { decideHomeScroll, keyToDirection, swipeDirection } from "./scroll";

const none = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false };

/** プロフィールが画面ちょうどの高さ (800px) のレイアウト */
const fit = (scrollY: number) => ({
  scrollY,
  viewportHeight: 800,
  profileTop: 0,
  profileBottom: 800,
  nextTop: 800,
});

/** プロフィールが画面 (600px) より高い (1000px) レイアウト */
const tall = (scrollY: number) => ({
  scrollY,
  viewportHeight: 600,
  profileTop: 0,
  profileBottom: 1000,
  nextTop: 1000,
});

describe("decideHomeScroll", () => {
  test("プロフィールの最上部で下方向なら次のセクションの最上部へ", () => {
    expect(decideHomeScroll(fit(0), "down")).toBe(800);
  });

  test("プロフィールの途中 (次のセクションの最上部より上) で下方向なら次のセクションの最上部へ", () => {
    expect(decideHomeScroll(fit(400), "down")).toBe(800);
  });

  test("次のセクションの最上部で上方向ならプロフィールの最上部へ", () => {
    expect(decideHomeScroll(fit(800), "up")).toBe(0);
    expect(decideHomeScroll(fit(801.5), "up")).toBe(0);
  });

  test("次のセクションの最上部で下方向は通常のスクロール", () => {
    expect(decideHomeScroll(fit(800), "down")).toBeUndefined();
  });

  test("次のセクションより下では通常のスクロール", () => {
    expect(decideHomeScroll(fit(1000), "up")).toBeUndefined();
    expect(decideHomeScroll(fit(1000), "down")).toBeUndefined();
  });

  test("プロフィールで上方向は通常のスクロール", () => {
    expect(decideHomeScroll(fit(0), "up")).toBeUndefined();
  });

  describe("プロフィールが画面より高いとき", () => {
    test("プロフィールの下端が画面に入るまでは、下方向も通常のスクロール", () => {
      expect(decideHomeScroll(tall(0), "down")).toBeUndefined();
      expect(decideHomeScroll(tall(300), "down")).toBeUndefined();
    });

    test("プロフィールの下端が画面に入ったら、下方向で次のセクションの最上部へ", () => {
      expect(decideHomeScroll(tall(400), "down")).toBe(1000);
      expect(decideHomeScroll(tall(700), "down")).toBe(1000);
    });

    test("次のセクションの最上部で上方向なら、プロフィールの最後の 1 画面へ", () => {
      expect(decideHomeScroll(tall(1000), "up")).toBe(400);
    });

    test("プロフィールの途中で上方向は通常のスクロール", () => {
      expect(decideHomeScroll(tall(400), "up")).toBeUndefined();
    });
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
