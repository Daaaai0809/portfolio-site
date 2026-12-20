import "reflect-metadata";
import { afterEach, describe, expect, mock, test } from "bun:test";
import type { LinkCard } from "../../../domain/linkCard/linkCard";
import { LinkCardRepository } from "./linkCardRepository";

const repository = new LinkCardRepository();
const originalFetch = globalThis.fetch;

/** URL ごとの応答を返す fetch のモック */
const mockFetch = (responses: Record<string, () => Response>) => {
  globalThis.fetch = mock(async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    return responses[url]?.() ?? new Response("not found", { status: 404 });
  }) as unknown as typeof fetch;
};

const page = (icon: string) =>
  new Response(`<title>Page</title><link rel="icon" href="${icon}">`, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });

/** 比較のため、リンクカードの値をプレーンなオブジェクトにする */
const plain = (card: LinkCard | null) =>
  card && {
    url: card.url,
    title: card.title,
    description: card.description,
    image: card.image,
    siteName: card.siteName,
    favicon: card.favicon,
  };

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("LinkCardRepository.findByUrl の favicon", () => {
  test("画像として読み込める favicon は残す", async () => {
    mockFetch({
      "https://example.com/": () => page("/icon.png"),
      "https://example.com/icon.png": () =>
        new Response(new Uint8Array([0x89]), { headers: { "content-type": "image/png" } }),
    });
    expect(plain(await repository.findByUrl("https://example.com/"))).toEqual({
      url: "https://example.com/",
      title: "Page",
      description: undefined,
      image: undefined,
      siteName: undefined,
      favicon: "https://example.com/icon.png",
    });
  });

  test("取得できない (404) favicon は null にする", async () => {
    mockFetch({ "https://example.com/": () => page("/missing.ico") });
    const card = await repository.findByUrl("https://example.com/");
    expect(card?.title).toBe("Page");
    expect(card?.favicon).toBeNull();
  });

  test("画像ではない (HTML が返る) favicon は省く", async () => {
    mockFetch({
      "https://example.com/": () => page("/icon"),
      "https://example.com/icon": () =>
        new Response("<html></html>", { headers: { "content-type": "text/html" } }),
    });
    expect((await repository.findByUrl("https://example.com/"))?.favicon).toBeNull();
  });

  test("プライベートなアドレスの favicon は取得せずに省く", async () => {
    mockFetch({ "https://example.com/": () => page("http://127.0.0.1/icon.png") });
    expect((await repository.findByUrl("https://example.com/"))?.favicon).toBeNull();
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test("<link rel=icon> がなければ /favicon.ico を確認し、読み込めれば使う", async () => {
    mockFetch({
      "https://example.com/a/b": () =>
        new Response("<title>Page</title>", { headers: { "content-type": "text/html" } }),
      "https://example.com/favicon.ico": () =>
        new Response(new Uint8Array([0]), { headers: { "content-type": "image/x-icon" } }),
    });
    expect((await repository.findByUrl("https://example.com/a/b"))?.favicon).toBe(
      "https://example.com/favicon.ico",
    );
  });

  test("<link rel=icon> がなく /favicon.ico も読み込めなければ null にする", async () => {
    mockFetch({
      "https://example.com/": () =>
        new Response("<title>Page</title>", { headers: { "content-type": "text/html" } }),
    });
    expect((await repository.findByUrl("https://example.com/"))?.favicon).toBeNull();
  });
});

describe("LinkCardRepository.findByUrl", () => {
  test("OGP を取得できなければ null を返す", async () => {
    mockFetch({});
    expect(await repository.findByUrl("https://example.com/")).toBeNull();
  });

  test("プライベートなアドレスのページは取得しない", async () => {
    mockFetch({});
    expect(await repository.findByUrl("http://127.0.0.1/")).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
