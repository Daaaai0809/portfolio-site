import { describe, expect, test } from "bun:test";
import { MAX_LINK_CARDS } from "@portfolio/schema";
import { chunkUrls } from "./link-card-urls";

describe("chunkUrls", () => {
  test("API の 1 回の上限ごとに分ける", () => {
    const urls = Array.from(
      { length: MAX_LINK_CARDS * 2 + 1 },
      (_, i) => `https://example.com/${i}`,
    );
    const chunks = chunkUrls(urls);
    expect(chunks.map((chunk) => chunk.length)).toEqual([MAX_LINK_CARDS, MAX_LINK_CARDS, 1]);
    expect(chunks.flat()).toEqual(urls);
    expect(chunkUrls([])).toEqual([]);
  });
});
