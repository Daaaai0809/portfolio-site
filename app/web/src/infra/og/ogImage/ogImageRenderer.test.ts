import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import {
  normalizeTitle,
  OG_SITE_NAME,
  type OgNode,
  ogImageElement,
  titleFontSize,
} from "./ogImageRenderer";

/** 要素の中の文字列をすべて集める */
const textsOf = (node: OgNode | string | undefined): string[] => {
  if (node === undefined) return [];
  if (typeof node === "string") return [node];
  const { children } = node.props;
  if (Array.isArray(children)) return children.flatMap(textsOf);
  return textsOf(children);
};

describe("titleFontSize", () => {
  test.each([
    ["あ".repeat(20), 72],
    ["あ".repeat(21), 60],
    ["あ".repeat(40), 60],
    ["あ".repeat(41), 52],
  ])("%s 文字", (title, size) => {
    expect(titleFontSize(title)).toBe(size);
  });

  test("サロゲートペア (絵文字) を 1 文字と数える", () => {
    expect(titleFontSize("🦒".repeat(20))).toBe(72);
  });
});

describe("normalizeTitle", () => {
  test("改行・タブ・連続する空白を 1 つの空白にまとめ、前後を除く", () => {
    expect(normalizeTitle("  Hello\n\tWorld  です ")).toBe("Hello World です");
  });
});

describe("ogImageElement", () => {
  test("タイトル・サイト名・ページの種類を描く", () => {
    const texts = textsOf(ogImageElement({ title: "記事のタイトル", label: "Product" }));
    expect(texts).toContain("記事のタイトル");
    expect(texts).toContain(OG_SITE_NAME);
    expect(texts).toContain("Product");
  });

  test("1200×630 で描く", () => {
    const { style } = ogImageElement({ title: "タイトル", label: "Blog" }).props;
    expect(style?.width).toBe(1200);
    expect(style?.height).toBe(630);
  });
});
