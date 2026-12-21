import { describe, expect, test } from "bun:test";
import { findImageContentProblem, matchesVideoSignature, mediaKey } from "./mediaContent";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const WEBP = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
const svg = (body: string) =>
  new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`);

describe("mediaKey", () => {
  test("{種別}/{UUID v7}.{拡張子} にする", () => {
    expect(mediaKey("blogs", "video/webm")).toMatch(/^blogs\/[0-9a-f-]{36}\.webm$/);
    expect(mediaKey("careers", "image/svg+xml")).toMatch(/^careers\/[0-9a-f-]{36}\.svg$/);
  });
});

describe("findImageContentProblem", () => {
  test("先頭のバイト列が形式と一致すれば問題なし", () => {
    expect(findImageContentProblem("image/png", PNG)).toBeNull();
    expect(findImageContentProblem("image/jpeg", JPEG)).toBeNull();
    expect(findImageContentProblem("image/webp", WEBP)).toBeNull();
  });

  test("先頭のバイト列が形式と違えば format-mismatch", () => {
    expect(findImageContentProblem("image/jpeg", PNG)).toEqual({ type: "format-mismatch" });
    expect(findImageContentProblem("image/webp", new TextEncoder().encode("RIFF0000WAVE"))).toEqual(
      {
        type: "format-mismatch",
      },
    );
  });

  test("安全な SVG は問題なし", () => {
    expect(findImageContentProblem("image/svg+xml", svg('<circle r="4" fill="red"/>'))).toBeNull();
  });

  test.each([
    ["<script>alert(1)</script>", "<script>"],
    ['<s:script xmlns:s="http://www.w3.org/2000/svg">x</s:script>', "<script>"],
    ["<foreignObject><div/></foreignObject>", "<foreignObject>"],
    ['<rect onload="alert(1)"/>', "on* 属性 (イベントハンドラ)"],
    ['<a href="&#106;avascript:alert(1)">x</a>', "javascript: URL"],
    ['<image href="java\tscript:alert(1)"/>', "javascript: URL"],
    ['<image href="data:text/html,x"/>', "data: URL (ラスター画像以外)"],
  ])("危険な内容を含む SVG は unsafe-svg (%s)", (body, detail) => {
    expect(findImageContentProblem("image/svg+xml", svg(body))).toEqual({
      type: "unsafe-svg",
      detail,
    });
  });

  test("<svg> がない・UTF-8 でないテキストは unsafe-svg", () => {
    expect(findImageContentProblem("image/svg+xml", new TextEncoder().encode("<html/>"))).toEqual({
      type: "unsafe-svg",
      detail: "<svg> 要素がありません",
    });
    expect(findImageContentProblem("image/svg+xml", new Uint8Array([0xff, 0xfe]))).toEqual({
      type: "unsafe-svg",
      detail: "UTF-8 のテキストではありません",
    });
  });
});

describe("matchesVideoSignature", () => {
  test("mp4 は 4 バイト目からの ftyp、webm は EBML のヘッダーで判定する", () => {
    const mp4 = new Uint8Array([0, 0, 0, 0x20, ...new TextEncoder().encode("ftypisom")]);
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0]);
    expect(matchesVideoSignature("video/mp4", mp4)).toBe(true);
    expect(matchesVideoSignature("video/webm", webm)).toBe(true);
    expect(matchesVideoSignature("video/mp4", webm)).toBe(false);
    expect(matchesVideoSignature("video/webm", mp4)).toBe(false);
  });
});
