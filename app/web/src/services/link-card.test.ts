import { afterEach, describe, expect, mock, test } from "bun:test";
import type { ServiceContext } from "./context";
import { getLinkCards } from "./link-card";

const ctx = {} as ServiceContext;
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

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("getLinkCards の favicon", () => {
  test("画像として読み込める favicon は残す", async () => {
    mockFetch({
      "https://example.com/": () => page("/icon.png"),
      "https://example.com/icon.png": () =>
        new Response(new Uint8Array([0x89]), { headers: { "content-type": "image/png" } }),
    });
    const result = await getLinkCards(ctx, ["https://example.com/"]);
    expect(result).toEqual({
      ok: true,
      data: {
        "https://example.com/": {
          url: "https://example.com/",
          title: "Page",
          favicon: "https://example.com/icon.png",
        },
      },
    });
  });

  test("取得できない (404) favicon は null にする", async () => {
    mockFetch({ "https://example.com/": () => page("/missing.ico") });
    const result = await getLinkCards(ctx, ["https://example.com/"]);
    expect(result.ok && result.data["https://example.com/"]).toEqual({
      url: "https://example.com/",
      title: "Page",
      favicon: null,
    });
  });

  test("画像ではない (HTML が返る) favicon は省く", async () => {
    mockFetch({
      "https://example.com/": () => page("/icon"),
      "https://example.com/icon": () =>
        new Response("<html></html>", { headers: { "content-type": "text/html" } }),
    });
    const result = await getLinkCards(ctx, ["https://example.com/"]);
    expect(result.ok && result.data["https://example.com/"]?.favicon).toBeNull();
  });

  test("プライベートなアドレスの favicon は取得せずに省く", async () => {
    mockFetch({ "https://example.com/": () => page("http://127.0.0.1/icon.png") });
    const result = await getLinkCards(ctx, ["https://example.com/"]);
    expect(result.ok && result.data["https://example.com/"]?.favicon).toBeNull();
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test("<link rel=icon> がなければ /favicon.ico を確認し、読み込めれば使う", async () => {
    mockFetch({
      "https://example.com/a/b": () =>
        new Response("<title>Page</title>", { headers: { "content-type": "text/html" } }),
      "https://example.com/favicon.ico": () =>
        new Response(new Uint8Array([0]), { headers: { "content-type": "image/x-icon" } }),
    });
    const result = await getLinkCards(ctx, ["https://example.com/a/b"]);
    expect(result.ok && result.data["https://example.com/a/b"]?.favicon).toBe(
      "https://example.com/favicon.ico",
    );
  });

  test("<link rel=icon> がなく /favicon.ico も読み込めなければ null にする", async () => {
    mockFetch({
      "https://example.com/": () =>
        new Response("<title>Page</title>", { headers: { "content-type": "text/html" } }),
    });
    const result = await getLinkCards(ctx, ["https://example.com/"]);
    expect(result.ok && result.data["https://example.com/"]?.favicon).toBeNull();
  });

  test("OGP を取得できなければ URL と favicon: null だけを返す", async () => {
    mockFetch({});
    const result = await getLinkCards(ctx, ["https://example.com/"]);
    expect(result.ok && result.data["https://example.com/"]).toEqual({
      url: "https://example.com/",
      favicon: null,
    });
  });
});
