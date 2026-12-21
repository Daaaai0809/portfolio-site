import { afterEach, describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import { TagApiClient } from "./tagApiClient";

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

describe("TagApiClient", () => {
  const client = new TagApiClient();
  const ID = "0193b2c4-0000-7000-8000-000000000001";

  test("各操作は対応するルートを呼び、タグ名は JSON で送る", async () => {
    const calls = mockFetch(() => json(ok(null)));
    await client.get(ID);
    await client.create({ name: "React" });
    await client.update(ID, { name: "TS" });
    await client.delete(ID);
    expect(calls.map(({ url, init }) => `${init.method} ${url}`)).toEqual([
      `GET /api/tags/${ID}`,
      "POST /api/tags",
      `PUT /api/tags/${ID}`,
      `DELETE /api/tags/${ID}`,
    ]);
    expect(calls[1]?.init.body).toBe(JSON.stringify({ name: "React" }));
    expect(calls[2]?.init.body).toBe(JSON.stringify({ name: "TS" }));
  });

  test("エラーの応答 (重複など) は Result のまま返す", async () => {
    const conflict = err(appError("CONFLICT", "重複", { name: ["重複"] }));
    mockFetch(() => json(conflict, 409));
    expect(await client.create({ name: "React" })).toEqual(conflict);
  });
});
