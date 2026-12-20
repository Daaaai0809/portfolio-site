import { afterEach, describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import { TechnologyApiClient } from "./technologyApiClient";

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

describe("TechnologyApiClient", () => {
  const client = new TechnologyApiClient();
  const ID = "0193b2c4-0000-7000-8000-000000000001";

  test("各操作は対応するルートを呼び、フォームは multipart/form-data のまま送る", async () => {
    const calls = mockFetch(() => json(ok(null)));
    const form = new FormData();
    form.append("name", "React");
    await client.get(ID);
    await client.create(form);
    await client.update(ID, form);
    await client.delete(ID);
    expect(calls.map(({ url, init }) => `${init.method} ${url}`)).toEqual([
      `GET /api/technologies/${ID}`,
      "POST /api/technologies",
      `PUT /api/technologies/${ID}`,
      `DELETE /api/technologies/${ID}`,
    ]);
    expect(calls[1]?.init.body).toBe(form);
    expect(calls[2]?.init.body).toBe(form);
  });

  test("エラーの応答 (重複など) は Result のまま返す", async () => {
    const conflict = err(appError("CONFLICT", "重複", { name: ["重複"] }));
    mockFetch(() => json(conflict, 409));
    expect(await client.create(new FormData())).toEqual(conflict);
  });
});
