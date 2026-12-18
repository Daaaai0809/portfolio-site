import { afterEach, describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import { CareerApiClient } from "./careerApiClient";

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

describe("CareerApiClient", () => {
  const client = new CareerApiClient();
  const ID = "0193b2c4-0000-7000-8000-000000000001";

  test("各操作は対応するルートを呼ぶ", async () => {
    const calls = mockFetch(() => json(ok(null)));
    const form = new FormData();
    await client.create(form);
    await client.update(ID, form);
    await client.delete(ID);
    await client.reorder([ID]);
    expect(calls.map(({ url, init }) => `${init.method} ${url}`)).toEqual([
      "POST /api/careers",
      `PUT /api/careers/${ID}`,
      `DELETE /api/careers/${ID}`,
      "PUT /api/careers/order",
    ]);
    expect(calls[0]?.init.body).toBe(form);
    expect(calls[3]?.init.body).toBe(JSON.stringify({ ids: [ID] }));
  });

  test("エラーの Result はステータスにかかわらずそのまま返す", async () => {
    const error = err(appError("NOT_FOUND", "経歴が見つかりません"));
    mockFetch(() => json(error, 404));
    expect(await client.delete(ID)).toEqual(error);
  });

  test("JSON 以外の応答 (ログイン画面など) は UNAUTHORIZED", async () => {
    mockFetch(() => new Response("<html></html>", { headers: { "content-type": "text/html" } }));
    const result = await client.delete(ID);
    expect(!result.ok && result.error.code).toBe("UNAUTHORIZED");
  });

  test("通信の失敗は INTERNAL_ERROR", async () => {
    mockFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    const result = await client.delete(ID);
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
