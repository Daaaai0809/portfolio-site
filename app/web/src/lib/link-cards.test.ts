import { describe, expect, test } from "bun:test";
import { type LinkCards, MAX_LINK_CARDS, type Result } from "@portfolio/schema";
import { chunkLinkCardUrls, getLinkCardsInChunks } from "./link-cards";

const urls = (count: number) => Array.from({ length: count }, (_, i) => `https://example.com/${i}`);

const card = (url: string) => ({ url, title: url });

describe("chunkLinkCardUrls", () => {
  test("上限ごとに分ける", () => {
    const chunks = chunkLinkCardUrls(urls(MAX_LINK_CARDS * 2 + 1));
    expect(chunks.map((chunk) => chunk.length)).toEqual([MAX_LINK_CARDS, MAX_LINK_CARDS, 1]);
  });

  test("URL がなければ空", () => {
    expect(chunkLinkCardUrls([])).toEqual([]);
  });
});

describe("getLinkCardsInChunks", () => {
  test("上限を超える URL を分けて取得し、まとめる", async () => {
    const calls: number[] = [];
    const getLinkCards = async (chunk: string[]): Promise<Result<LinkCards>> => {
      calls.push(chunk.length);
      return { ok: true, data: Object.fromEntries(chunk.map((url) => [url, card(url)])) };
    };
    const all = urls(MAX_LINK_CARDS + 5);
    const result = await getLinkCardsInChunks(getLinkCards, all);
    expect(calls).toEqual([MAX_LINK_CARDS, 5]);
    expect(Object.keys(result)).toEqual(all);
  });

  test("取得に失敗した分だけを除く", async () => {
    let call = 0;
    const getLinkCards = async (chunk: string[]): Promise<Result<LinkCards>> =>
      call++ === 0
        ? { ok: false, error: { code: "INTERNAL_ERROR", message: "失敗" } }
        : { ok: true, data: Object.fromEntries(chunk.map((url) => [url, card(url)])) };
    const all = urls(MAX_LINK_CARDS + 2);
    const result = await getLinkCardsInChunks(getLinkCards, all);
    expect(Object.keys(result)).toEqual(all.slice(MAX_LINK_CARDS));
  });

  test("URL がなければ取得しない", async () => {
    let called = false;
    const result = await getLinkCardsInChunks(async () => {
      called = true;
      return { ok: true, data: {} };
    }, []);
    expect(called).toBe(false);
    expect(result).toEqual({});
  });
});
