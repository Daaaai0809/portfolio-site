import { describe, expect, test } from "bun:test";
import { type RssItem, toRssXml } from "./rss";

const ITEM: RssItem = {
  title: "記事",
  url: "https://example.com/blog/1",
  publishedAt: new Date("2026-12-01T03:04:05Z"),
  categories: ["TypeScript", "Go"],
};

const render = (items: RssItem[]) =>
  toRssXml({
    title: "Blog",
    description: "一覧",
    url: "https://example.com/blog",
    feedUrl: "https://example.com/blog/feed.xml",
    items,
  });

describe("toRssXml", () => {
  test("チャンネルと項目を RSS 2.0 で出す", () => {
    const xml = render([ITEM]);
    expect(xml).toStartWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"');
    expect(xml).toContain('<atom:link href="https://example.com/blog/feed.xml" rel="self"');
    expect(xml).toContain('<guid isPermaLink="true">https://example.com/blog/1</guid>');
    expect(xml).toContain("<pubDate>Tue, 01 Dec 2026 03:04:05 GMT</pubDate>");
    expect(xml).toContain("<category>TypeScript</category>\n<category>Go</category>");
    expect(xml).not.toContain("content:encoded>");
  });

  test("要約があれば description に載せ、なければ項目の description を出さない", () => {
    expect(render([{ ...ITEM, description: "A & B" }])).toContain(
      "<description>A &amp; B</description>",
    );
    expect(render([ITEM]).match(/<description>/g)).toHaveLength(1);
  });

  test("0 件でもチャンネルを出す", () => {
    const xml = render([]);
    expect(xml).toContain("<title>Blog</title>");
    expect(xml).not.toContain("<item>");
  });

  test("XML の特殊文字と ]]> をエスケープする", () => {
    const xml = render([
      { ...ITEM, title: 'a & b < c "d"', categories: ["C&C"], contentHtml: "<p>]]> &amp;</p>" },
    ]);
    expect(xml).toContain("<title>a &amp; b &lt; c &quot;d&quot;</title>");
    expect(xml).toContain("<category>C&amp;C</category>");
    expect(xml).toContain("<content:encoded>&lt;p&gt;]]&gt; &amp;amp;&lt;/p&gt;</content:encoded>");
  });

  test("XML に書けない文字を除き、改行と絵文字は残す", () => {
    const xml = render([{ ...ITEM, title: "a\u0000\u0008\uD800b\n🦒\uFFFF" }]);
    expect(xml).toContain("<title>ab\n🦒</title>");
  });

  test("投稿日がなければ pubDate を出さない", () => {
    expect(render([{ ...ITEM, publishedAt: null }])).not.toContain("pubDate");
  });
});
