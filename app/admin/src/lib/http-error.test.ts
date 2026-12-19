import { describe, expect, test } from "bun:test";
import { errorTitle } from "./error-title";
import { HttpError } from "./http-error";

describe("HttpError", () => {
  test("Void が _error を描画する形 (status と getResponse) を持つ", async () => {
    const error = new HttpError(403, "forbidden");
    expect(error.status).toBe(403);
    expect(error.message).toBe("forbidden");
    const res = error.getResponse();
    expect(res.status).toBe(403);
    expect(await res.text()).toBe("forbidden");
  });
});

describe("errorTitle", () => {
  test.each([
    [401, "401 Unauthorized"],
    [403, "403 Forbidden"],
    [500, "Internal Server Error"],
  ])("%p → %p", (status, title) => {
    expect(errorTitle(status)).toBe(title);
  });
});
