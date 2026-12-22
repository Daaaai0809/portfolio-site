import { describe, expect, test } from "bun:test";
import { markdownToFeedHtml } from "./markdown-to-feed-html";

const PAGE_URL = "https://example.com/blog/1";
const render = (markdown: string) => markdownToFeedHtml(markdown, PAGE_URL);

describe("markdownToFeedHtml", () => {
  test("数式は TeX の表記のまま code で出す", () => {
    const html = render("文中の $x^2$\n\n$$\ny = 1\n$$");
    expect(html).toContain('<code class="language-math math-inline">x^2</code>');
    expect(html).toContain('<pre><code class="language-math math-display">y = 1');
    expect(html).not.toContain("katex");
  });

  test("コードはハイライトせずに出す", () => {
    expect(render("```ts\nconst a = 1;\n```")).toBe(
      '<pre><code class="language-ts">const a = 1;\n</code></pre>',
    );
  });

  test("URL だけの行 (リンクカード・YouTube) は通常のリンクにする", () => {
    expect(render("https://example.org/a")).toBe(
      '<p><a href="https://example.org/a">https://example.org/a</a></p>',
    );
    const youtube = render("https://youtu.be/dQw4w9WgXcQ");
    expect(youtube).toContain('<a href="https://youtu.be/dQw4w9WgXcQ">');
    expect(youtube).not.toContain("<iframe");
  });

  test("画像は拡大表示のボタンを付けず、絶対 URL にする", () => {
    expect(render("![図](/images/a.png)")).toBe(
      '<p><img src="https://example.com/images/a.png" alt="図"></p>',
    );
  });

  test("動画のファイルは動画へのリンクにする。リンクの中では文字だけにする", () => {
    const url = "https://cdn.example.com/a.mp4";
    expect(render(`![デモ](${url})`)).toBe(`<p><a href="${url}">デモ</a></p>`);
    expect(render(`![](${url})`)).toBe(`<p><a href="${url}">${url}</a></p>`);
    expect(render(`[![デモ](${url})](https://example.org/)`)).toBe(
      '<p><a href="https://example.org/">デモ</a></p>',
    );
  });

  test("相対 URL・ページ内リンクを絶対 URL にする", () => {
    const html = render("## 見出し\n\n[上へ](#見出し) [一覧](/blog) [外部](https://example.org/)");
    expect(html).toContain('<h2 id="見出し">');
    expect(html).toContain(`<a href="${PAGE_URL}#${encodeURIComponent("見出し")}">`);
    expect(html).toContain('<a href="https://example.com/blog">');
    expect(html).toContain('<a href="https://example.org/">');
  });

  test("srcset の URL も絶対 URL にする", () => {
    expect(
      render('<picture><source srcset="/a.png 1x, /b.png 2x"><img src="/a.png" alt=""></picture>'),
    ).toContain("https://example.com/a.png 1x, https://example.com/b.png 2x");
  });

  test("危険な HTML は落とす", () => {
    expect(render('<script>alert(1)</script><a href="javascript:alert(1)">a</a>')).not.toContain(
      "script",
    );
  });
});
