import { describe, expect, test } from "bun:test";
import { OG_DESCRIPTION_MAX_LENGTH, toOgDescription } from "./og-description";

describe("toOgDescription", () => {
  test("記法を除いたテキストをそのまま返す", () => {
    expect(toOgDescription("## 概要\n\n**ポートフォリオ** サイト")).toBe(
      "概要 ポートフォリオ サイト",
    );
  });

  test("最大の文字数ちょうどなら省略しない", () => {
    const text = "あ".repeat(OG_DESCRIPTION_MAX_LENGTH);
    expect(toOgDescription(text)).toBe(text);
  });

  test("超えたら … を含めて最大の文字数に収め、絵文字の途中で切らない", () => {
    expect(toOgDescription("🦒".repeat(OG_DESCRIPTION_MAX_LENGTH + 1))).toBe(
      `${"🦒".repeat(OG_DESCRIPTION_MAX_LENGTH - 1)}…`,
    );
  });
});
