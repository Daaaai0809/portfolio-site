import { afterEach, describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import { ProductApiClient } from "./productApiClient";

// NOTE: fetch をモックし、呼び出すルートと応答の扱いを確かめる

const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});

const mockFetch = (response: () => Response) => {
  const calls: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return response();
  }) as typeof fetch;
  return calls;
};

const json = (body: unknown, status = 200) => Response.json(body, { status });

describe("ProductApiClient", () => {
  const client = new ProductApiClient();
  const ID = "0193b2c4-0000-7000-8000-000000000001";

  test("各操作は対応するルートを呼び、フォームは multipart/form-data のまま送る", async () => {
    const calls = mockFetch(() => json(ok(null)));
    const form = new FormData();
    form.append("title", "Portfolio");
    await client.create(form);
    await client.update(ID, form);
    await client.delete(ID);
    await client.deleteThumbnail(ID, "t1");
    await client.linkCards(["https://example.com"]);
    await client.uploadMedia(new File([new Uint8Array(1)], "a.png", { type: "image/png" }));
    expect(calls.map(({ url, init }) => `${init.method} ${url}`)).toEqual([
      "POST /api/products",
      `PUT /api/products/${ID}`,
      `DELETE /api/products/${ID}`,
      `DELETE /api/products/${ID}/thumbnails/t1`,
      "POST /api/products/link-cards",
      "POST /api/products/media",
    ]);
    expect(calls[0]?.init.body).toBe(form);
    expect(calls[4]?.init.body).toBe(JSON.stringify({ urls: ["https://example.com"] }));
    expect(new Headers(calls[5]?.init.headers).get("content-type")).toBe("image/png");
  });

  test("エラーの応答は Result のまま返す", async () => {
    const failure = err(appError("VALIDATION_ERROR", "入力", { title: ["必須"] }));
    mockFetch(() => json(failure, 400));
    expect(await client.create(new FormData())).toEqual(failure);
  });
});
