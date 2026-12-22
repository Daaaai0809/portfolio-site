import { describe, expect, test } from "bun:test";
import { extractPlainText } from "./plain-text";

describe("extractPlainText", () => {
  test("記法を除き、段落・見出し・リストの項目を空白で区切る", () => {
    const markdown =
      "# 概要\n\n**太字** と [リンク](https://example.com) と `code`。\n\n- 一\n- 二";
    expect(extractPlainText(markdown)).toBe("概要 太字 と リンク と code。 一 二");
  });

  test("文中の強調の前後に空白を入れない", () => {
    expect(extractPlainText("これは **重要** です。<b>本当</b>に")).toBe(
      "これは 重要 です。本当に",
    );
  });

  test("画像・コードブロック・URL だけの行を含めない", () => {
    const markdown =
      "前\n\n![説明](https://example.com/a.png)\n\n!{ラベル}(https://example.com/b.png)[説明]\n\n```ts\nconst a = 1;\n```\n\nhttps://example.com\n\n後";
    expect(extractPlainText(markdown)).toBe("前 後");
  });

  test("文字がなければ空", () => {
    expect(extractPlainText("")).toBe("");
  });
});
