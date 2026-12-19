import { describe, expect, test } from "bun:test";
import { appError, err, type ErrorCode, ok } from "@portfolio/schema";
import { jsonResult } from "./httpResponse";

describe("jsonResult", () => {
  test("成功は 200 と Result の JSON", async () => {
    const res = jsonResult(ok({ id: "a" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual(ok({ id: "a" }));
  });

  test.each<[ErrorCode, number]>([
    ["NOT_FOUND", 404],
    ["VALIDATION_ERROR", 400],
    ["CONFLICT", 409],
    ["UNAUTHORIZED", 401],
    ["FORBIDDEN", 403],
    ["INTERNAL_ERROR", 500],
  ])("%s は %d", async (code, status) => {
    const result = err(appError(code, "message"));
    const res = jsonResult(result);
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual(result);
  });
});
