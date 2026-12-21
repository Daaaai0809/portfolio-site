import { describe, expect, test } from "bun:test";
import { formatDate, toIsoString } from "./date";

describe("formatDate", () => {
  test("日本時間の日付にする", () => {
    expect(formatDate(new Date("2026-12-21T03:00:00Z"))).toBe("2026/12/21");
    // NOTE: UTC では前日でも、日本時間では翌日になる
    expect(formatDate("2026-12-31T15:30:00Z")).toBe("2027/01/01");
  });
});

describe("toIsoString", () => {
  test("ISO 8601 にする", () => {
    expect(toIsoString("2026-12-21T03:00:00+09:00")).toBe("2026-12-20T18:00:00.000Z");
  });
});
