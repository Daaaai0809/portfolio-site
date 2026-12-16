import { describe, expect, test } from "bun:test";
import { extractLinkCardUrls, splitLinkCards } from "./link-card";
import { markdownToHtml } from "./markdown-to-html";

describe("extractLinkCardUrls", () => {
  test("段落に URL だけを書いた行の URL を取り出す", () => {
    expect(
      extractLinkCardUrls(["前文", "", "https://example.com/a", "", "後文"].join("\n")),
    ).toEqual(["https://example.com/a"]);
  });

  test("<URL> の自動リンクも対象にする", () => {
    expect(extractLinkCardUrls("<https://example.com/b>")).toEqual(["https://example.com/b"]);
  });

  test("文中の URL・文字付きのリンク・リストの中の URL は対象にしない", () => {
    const markdown = [
      "see https://example.com/inline",
      "",
      "[説明](https://example.com/text)",
      "",
      "- https://example.com/list",
    ].join("\n");
    expect(extractLinkCardUrls(markdown)).toEqual([]);
  });

  test("同じ URL は 1 つにまとめる", () => {
    expect(
      extractLinkCardUrls(["https://example.com", "", "https://example.com"].join("\n")),
    ).toEqual(["https://example.com"]);
  });

  test("日本語などを含む URL も対象にする (href は百分率エンコードされる)", () => {
    expect(extractLinkCardUrls("https://example.com/日本語")).toEqual([
      "https://example.com/%E6%97%A5%E6%9C%AC%E8%AA%9E",
    ]);
  });

  test("文字が URL と違うリンクは、URL のように見えても対象にしない", () => {
    expect(extractLinkCardUrls("[https://example.com/a](https://example.com/b)")).toEqual([]);
  });

  test("http / https 以外は対象にしない", () => {
    expect(extractLinkCardUrls("<mailto:a@example.com>")).toEqual([]);
  });
});

describe("markdownToHtml のリンクカードの目印", () => {
  test("URL だけの行を data-link-card の div にし、中は通常のリンクのまま残す", () => {
    expect(markdownToHtml("https://example.com/a?x=1&y=2").trim()).toBe(
      '<div data-link-card="https://example.com/a?x=1&#x26;y=2"><a href="https://example.com/a?x=1&#x26;y=2">https://example.com/a?x=1&#x26;y=2</a></div>',
    );
  });

  test("id を持つ段落はリンクカードにせず、ページ内リンクの行き先を残す", () => {
    const html = markdownToHtml(
      [
        '<p id="target"><a href="https://example.com">https://example.com</a></p>',
        "",
        "[jump](#target)",
      ].join("\n"),
    );
    expect(html).not.toContain("data-link-card");
    expect(html).toContain('id="user-content-target"');
    expect(
      extractLinkCardUrls(
        '<p id="target"><a href="https://example.com">https://example.com</a></p>',
      ),
    ).toEqual([]);
  });

  test.each([
    '<p><a id="target" href="https://example.com">https://example.com</a></p>',
    '<p><a name="target" href="https://example.com">https://example.com</a></p>',
  ])("id / name を持つリンクはリンクカードにせず、ページ内リンクの行き先を残す: %s", (source) => {
    const html = markdownToHtml([source, "", "[jump](#target)"].join("\n"));
    expect(html).not.toContain("data-link-card");
    expect(html).toContain('href="#user-content-target"');
    expect(extractLinkCardUrls(source)).toEqual([]);
  });

  test("本文の HTML に書いた data-link-card は sanitize で落とし、目印を偽造できない", () => {
    const html = markdownToHtml('<div data-link-card="https://evil.example">x</div>');
    expect(html).not.toContain("data-link-card");
  });
});

describe("splitLinkCards", () => {
  test("HTML とリンクカードの目印に分け、属性の文字参照を戻す", () => {
    const html = markdownToHtml(
      ["前文", "", "https://example.com/a?x=1&y=2", "", "後文"].join("\n"),
    );
    const segments = splitLinkCards(html);

    expect(segments.map((segment) => segment.type)).toEqual(["html", "linkCard", "html"]);
    expect(segments[1]).toEqual({ type: "linkCard", url: "https://example.com/a?x=1&y=2" });
    expect(segments[0]).toEqual({ type: "html", html: "<p>前文</p>\n" });
  });

  test("URL の中の文字参照のような文字列を二重に戻さない", () => {
    const url = "https://example.com/?q=&quot;&amp;r=&#x26;";
    const segments = splitLinkCards(markdownToHtml(`<${url}>`));
    expect(segments).toEqual([{ type: "linkCard", url }]);
    expect(extractLinkCardUrls(`<${url}>`)).toEqual([url]);
  });

  test("目印がなければ HTML 1 つだけを返す", () => {
    expect(splitLinkCards("<p>本文</p>")).toEqual([{ type: "html", html: "<p>本文</p>" }]);
  });
});
