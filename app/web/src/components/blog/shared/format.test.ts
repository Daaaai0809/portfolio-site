import { describe, expect, test } from "bun:test";
import { formatDate, formatViews } from "./format";

describe("formatDate", () => {
  test("日本時間の日付にする", () => {
    expect(formatDate("2026-12-20T15:30:00.000Z")).toBe("2026/12/21");
  });
});

describe("formatViews", () => {
  test("3 桁区切りにする", () => {
    expect(formatViews(1234567)).toBe("1,234,567");
  });
});
