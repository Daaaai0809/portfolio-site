import { afterEach, describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import { BlogApiClient } from "./blogApiClient";

// NOTE: fetch をモックし、呼び出すルートと送る本文を確かめる

const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});

const mockFetch = () => {
  const calls: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Response.json(ok(null));
  }) as typeof fetch;
  return calls;
};

describe("BlogApiClient", () => {
  const client = new BlogApiClient();
  const ID = "0193b2c4-0000-7000-8000-000000000001";
  const input = { title: "t", body: "b", status: "draft", tagIds: [] };

  test("各操作は対応するルートを呼び、本文は JSON で送る", async () => {
    const calls = mockFetch();
    await client.create(input);
    await client.update(ID, input);
    await client.delete(ID);
    await client.linkCards(["https://example.com/"]);
    expect(calls.map(({ url, init }) => `${init.method} ${url}`)).toEqual([
      "POST /api/blogs",
      `PUT /api/blogs/${ID}`,
      `DELETE /api/blogs/${ID}`,
      "POST /api/blogs/link-cards",
    ]);
    expect(calls[0]?.init.body).toBe(JSON.stringify(input));
    expect(calls[3]?.init.body).toBe(JSON.stringify({ urls: ["https://example.com/"] }));
  });

  test("メディアはファイルの中身をそのまま送り、形式を Content-Type にする", async () => {
    const calls = mockFetch();
    const file = new File([new Uint8Array([1, 2, 3])], "demo.mp4", { type: "video/mp4" });
    await client.uploadMedia(file);
    expect(calls[0]?.url).toBe("/api/blogs/media");
    expect(calls[0]?.init.method).toBe("POST");
    expect(calls[0]?.init.body).toBe(file);
    const headers = calls[0]?.init.headers as Record<string, string> | undefined;
    expect(headers?.["content-type"]).toBe("video/mp4");
  });
});
