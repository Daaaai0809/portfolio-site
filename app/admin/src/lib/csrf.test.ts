import { describe, expect, test } from "bun:test";
import { isSameOriginRequest } from "./csrf";

const request = (method: string, headers: Record<string, string> = {}) =>
  new Request("https://admin.example.com/api/careers", { method, headers });

describe("isSameOriginRequest", () => {
  test("GET などの状態を変えないメソッドは確認しない", () => {
    expect(isSameOriginRequest(request("GET", { origin: "https://evil.example.com" }))).toBe(true);
  });

  test("同じオリジンの Origin は許可する", () => {
    expect(isSameOriginRequest(request("POST", { origin: "https://admin.example.com" }))).toBe(
      true,
    );
  });

  test("別のオリジンの Origin は拒否する", () => {
    expect(isSameOriginRequest(request("PUT", { origin: "https://evil.example.com" }))).toBe(false);
    expect(isSameOriginRequest(request("DELETE", { origin: "null" }))).toBe(false);
  });

  test("Origin が無ければ Sec-Fetch-Site で判断する", () => {
    expect(isSameOriginRequest(request("POST", { "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOriginRequest(request("POST", { "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOriginRequest(request("POST"))).toBe(false);
  });
});
