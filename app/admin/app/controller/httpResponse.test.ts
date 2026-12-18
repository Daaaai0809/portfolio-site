import { describe, expect, test } from "bun:test";
import { appError, type ErrorCode, err, ok } from "@portfolio/schema";
import { Hono } from "hono";
import { jsonResult } from "./httpResponse";

const respond = (result: Parameters<typeof jsonResult>[1]) => {
  const app = new Hono();
  app.get("/", (c) => jsonResult(c, result));
  return app.request("/");
};

describe("jsonResult", () => {
  test("成功は 200 と Result の JSON", async () => {
    const res = await respond(ok({ id: "a" }));
    expect(res.status).toBe(200);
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
    const res = await respond(result);
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual(result);
  });
});
