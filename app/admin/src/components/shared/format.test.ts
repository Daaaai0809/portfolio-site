import { describe, expect, test } from "bun:test";
import { splitDateTime } from "./format";

describe("splitDateTime", () => {
  test("日本時間の日付と時刻に分ける", () => {
    expect(splitDateTime("2026-12-31T15:05:00.000Z")).toEqual({
      date: "2027/01/01",
      time: "00:05",
    });
  });
});
