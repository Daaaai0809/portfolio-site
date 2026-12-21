import { describe, expect, test } from "bun:test";
import { calcAge, formatBirthDate } from "./age";

describe("calcAge", () => {
  const BIRTH = "2002-08-09";

  test("誕生日の前日までは前の年齢、誕生日から 1 歳増える", () => {
    expect(calcAge(BIRTH, new Date("2026-08-08T12:00:00+09:00"))).toBe(23);
    expect(calcAge(BIRTH, new Date("2026-08-09T00:00:00+09:00"))).toBe(24);
    expect(calcAge(BIRTH, new Date("2026-12-21T12:00:00+09:00"))).toBe(24);
    expect(calcAge(BIRTH, new Date("2027-01-01T00:00:00+09:00"))).toBe(24);
  });

  test("日本時間で数える (UTC では誕生日の前日でも、日本時間で誕生日なら増える)", () => {
    // NOTE: 2026-08-08T15:00:00Z は日本時間で 2026-08-09 00:00
    expect(calcAge(BIRTH, new Date("2026-08-08T14:59:59Z"))).toBe(23);
    expect(calcAge(BIRTH, new Date("2026-08-08T15:00:00Z"))).toBe(24);
  });

  test("月が誕生月より前なら前の年齢", () => {
    expect(calcAge(BIRTH, new Date("2026-07-31T12:00:00+09:00"))).toBe(23);
  });

  test("2 月 29 日生まれは、うるう年でない年は 3 月 1 日から増える", () => {
    expect(calcAge("2004-02-29", new Date("2025-02-28T12:00:00+09:00"))).toBe(20);
    expect(calcAge("2004-02-29", new Date("2025-03-01T00:00:00+09:00"))).toBe(21);
  });
});

describe("formatBirthDate", () => {
  test("先頭の 0 を付けずに年月日で表す", () => {
    expect(formatBirthDate("2002-08-09")).toBe("2002年8月9日");
  });
});
