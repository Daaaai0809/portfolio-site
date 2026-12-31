import { describe, expect, test } from "bun:test";
import { blogFeed, blogListFeed } from "./feed";

const ORIGIN = "https://example.com";
const publishedAt = new Date("2026-12-01T00:00:00Z");
const blog = { id: "b1", title: "記事", publishedAt, tags: [{ name: "Go" }], body: "[a](/x) 本文" };

describe("一覧のフィード", () => {
  test("タイトル・URL・投稿日・タグ・要約を載せ、本文は載せない", () => {
    const xml = blogListFeed([{ ...blog, summary: "記事の概要" }], ORIGIN);
    expect(xml).toContain("<link>https://example.com/blog</link>");
    expect(xml).toContain('href="https://example.com/blog/feed.xml"');
    expect(xml).toContain("<link>https://example.com/blog/b1</link>");
    expect(xml).toContain("<category>Go</category>");
    expect(xml).toContain("<description>記事の概要</description>");
    expect(xml).not.toContain("本文");
  });

  test("要約がまだない記事は、要約なしで載せる", () => {
    const xml = blogListFeed([{ ...blog, summary: null }], ORIGIN);
    expect(xml).toContain("<title>記事</title>");
    expect(xml).not.toContain("null");
  });
});

describe("詳細のフィード", () => {
  test("本文の全文を HTML で載せる", () => {
    const xml = blogFeed(blog, ORIGIN);
    expect(xml).toContain('href="https://example.com/blog/b1/feed.xml"');
    expect(xml).toContain("&lt;a href=&quot;https://example.com/x&quot;&gt;a&lt;/a&gt; 本文");
  });
});
