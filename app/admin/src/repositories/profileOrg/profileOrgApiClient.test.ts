import { afterEach, describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import { ProfileOrgApiClient } from "./profileOrgApiClient";

// NOTE: fetch をモックし、呼び出すルートと送る本文を確かめる
const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});

describe("ProfileOrgApiClient", () => {
  test("PUT /api/profile-org に所属を JSON で送り、Result を返す", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const body = ok({ currentOrg: "大学院 M2", updatedAt: null });
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return Response.json(body);
    }) as typeof fetch;

    expect(await new ProfileOrgApiClient().update({ currentOrg: "大学院 M2" })).toEqual(body);
    expect(calls.map(({ url, init }) => `${init.method} ${url}`)).toEqual(["PUT /api/profile-org"]);
    expect(calls[0]?.init.body).toBe(JSON.stringify({ currentOrg: "大学院 M2" }));
  });
});
