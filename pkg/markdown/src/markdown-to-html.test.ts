import { describe, expect, test } from "bun:test";
import { markdownToHtml } from "./markdown-to-html";

const render = (markdown: string) => markdownToHtml(markdown).trim();

describe("GFM", () => {
  test("表を変換し、列の揃えを align 属性で残す", () => {
    const html = render(["| a | b |", "| --- | :-: |", "| 1 | 2 |"].join("\n"));

    expect(html).toContain("<table>");
    expect(html).toContain("<th>a</th>");
    expect(html).toContain('<th align="center">b</th>');
    expect(html).toContain('<td align="center">2</td>');
  });

  test("タスクリストを無効化されたチェックボックスに変換する", () => {
    const html = render(["- [x] done", "- [ ] todo"].join("\n"));

    expect(html).toContain('<ul class="contains-task-list">');
    expect(html).toContain(
      '<li class="task-list-item"><input type="checkbox" checked disabled> done</li>',
    );
    expect(html).toContain('<li class="task-list-item"><input type="checkbox" disabled> todo</li>');
  });

  test("打消し線を del に変換する", () => {
    expect(render("~~strike~~")).toBe("<p><del>strike</del></p>");
  });

  test("URL を自動でリンクにする", () => {
    expect(render("see https://example.com")).toBe(
      '<p>see <a href="https://example.com">https://example.com</a></p>',
    );
  });

  test("脚注の参照と本文の id / href が一致する", () => {
    const html = render(["本文[^1]", "", "[^1]: 注釈"].join("\n"));

    expect(html).toContain(
      '<a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref',
    );
    expect(html).toContain('<li id="user-content-fn-1">');
    expect(html).toContain('<a href="#user-content-fnref-1" data-footnote-backref');
    expect(html).not.toContain("user-content-user-content-");
  });

  test("非 ASCII のラベルの脚注でも参照と本文の id / href が一致する", () => {
    const html = render(["本文[^注]", "", "[^注]: 説明"].join("\n"));

    expect(html).toContain(
      '<a href="#user-content-fn-%E6%B3%A8" id="user-content-fnref-%E6%B3%A8" data-footnote-ref',
    );
    expect(html).toContain('<li id="user-content-fn-%E6%B3%A8">');
    expect(html).toContain('<a href="#user-content-fnref-%E6%B3%A8" data-footnote-backref');
  });

  test("脚注の参照の aria-describedby が脚注の見出しの id と一致する", () => {
    const html = render(["本文[^1]", "", "[^1]: 注釈"].join("\n"));

    expect(html).toContain('aria-describedby="user-content-footnote-label"');
    expect(html).toContain('id="user-content-footnote-label"');
  });
});

describe("数式 (KaTeX)", () => {
  test("インラインの数式を KaTeX の HTML に変換する", () => {
    const html = render("$E=mc^2$");

    expect(html).toStartWith('<p><span class="katex">');
    expect(html).toContain('<annotation encoding="application/x-tex">E=mc^2</annotation>');
    expect(html).not.toContain("language-math");
  });

  test("ブロックの数式を display の KaTeX に変換する", () => {
    const html = render(["$$", "\\frac{1}{2}", "$$"].join("\n"));

    expect(html).toStartWith('<span class="katex-display">');
    expect(html).toContain('display="block"');
  });

  test("math のコードブロックも display の数式として扱う", () => {
    const html = render(["```math", "a^2", "```"].join("\n"));

    expect(html).toStartWith('<span class="katex-display">');
  });

  test("不正な数式でも例外にせずエラー表示にする", () => {
    expect(() => render("$\\frac{$")).not.toThrow();
    expect(render("$\\frac{$")).toContain("katex-error");
  });
});

describe("コードハイライト", () => {
  test("言語を指定したコードブロックを highlight.js のクラスで装飾する", () => {
    const html = render(["```ts", "const x: number = 1;", "```"].join("\n"));

    expect(html).toContain('<pre><code class="hljs language-ts">');
    expect(html).toContain('<span class="hljs-keyword">const</span>');
    expect(html).toContain('<span class="hljs-number">1</span>');
  });

  test("未知の言語はハイライトせずにそのまま出力する", () => {
    const html = render(["```unknown-lang", "<b>x</b>", "```"].join("\n"));

    expect(html).toBe(
      '<pre><code class="hljs language-unknown-lang">&#x3C;b>x&#x3C;/b>\n</code></pre>',
    );
  });

  test("インラインコードの中身はエスケープする", () => {
    expect(render("`<script>`")).toBe("<p><code>&#x3C;script></code></p>");
  });
});

describe("見出し", () => {
  test("見出しに ID を付け、重複には連番を付ける", () => {
    const html = render(["# Hello World", "## 日本語 見出し", "## Hello World"].join("\n"));

    expect(html).toContain('<h1 id="hello-world">Hello World</h1>');
    expect(html).toContain('<h2 id="日本語-見出し">日本語 見出し</h2>');
    expect(html).toContain('<h2 id="hello-world-1">Hello World</h2>');
  });
});

describe("ページ内リンク", () => {
  test("生 HTML で id を付けた要素へのリンクを、接頭辞付きの id に合わせる", () => {
    const html = render(["[jump](#part)", "", '<h2 id="part">Part</h2>'].join("\n"));

    expect(html).toContain('<a href="#user-content-part">jump</a>');
    expect(html).toContain('<h2 id="user-content-part">Part</h2>');
  });

  test("接頭辞で始まる id を作者が付けた要素へのリンクも、二重の接頭辞付きの id に合わせる", () => {
    const html = render(
      ["[jump](#user-content-part)", "", '<h2 id="user-content-part">Part</h2>'].join("\n"),
    );

    expect(html).toContain('<a href="#user-content-user-content-part">jump</a>');
    expect(html).toContain('<h2 id="user-content-user-content-part">Part</h2>');
  });

  test("生 HTML の <a name> へのリンクを、接頭辞付きの name に合わせる", () => {
    const html = render(["[jump](#part)", "", '<a name="part"></a>'].join("\n"));

    expect(html).toContain('<a href="#user-content-part">jump</a>');
    expect(html).toContain('<a name="user-content-part"></a>');
  });

  test("rehype-slug が付ける見出しの id へのリンクは書き換えない", () => {
    const html = render(["[見出しへ](#見出し)", "", "## 見出し"].join("\n"));

    expect(html).toContain('<a href="#%E8%A6%8B%E5%87%BA%E3%81%97">見出しへ</a>');
    expect(html).toContain('<h2 id="見出し">見出し</h2>');
  });

  test("存在しない id へのリンクは書き換えない", () => {
    expect(render("[x](#missing)")).toBe('<p><a href="#missing">x</a></p>');
  });
});

describe("生 HTML", () => {
  test("許可リストにある要素は残す", () => {
    const html = render(
      "<details><summary>概要</summary>本文</details>\n\n<kbd>Ctrl</kbd> H<sub>2</sub>O",
    );

    expect(html).toContain("<details><summary>概要</summary>本文</details>");
    expect(html).toContain("<kbd>Ctrl</kbd> H<sub>2</sub>O");
  });

  test("id には接頭辞を付け、style・class は除去する", () => {
    expect(render('<div id="foo" class="evil" style="color:red">x</div>')).toBe(
      '<div id="user-content-foo">x</div>',
    );
  });
});

describe("XSS", () => {
  const cases: [name: string, markdown: string][] = [
    ["script 要素", "<script>alert(1)</script>"],
    ["イベントハンドラ属性", '<img src="x.png" onerror="alert(1)">'],
    ["javascript: の href (HTML)", '<a href="javascript:alert(1)">x</a>'],
    ["javascript: の href (Markdown)", "[x](javascript:alert)"],
    ["javascript: の画像 (Markdown)", "![x](javascript:alert)"],
    ["data: の href", '<a href="data:text/html,<script>alert(1)</script>">x</a>'],
    ["iframe 要素", '<iframe src="https://example.com"></iframe>'],
    ["style 要素", "<style>body{display:none}</style>"],
    ["svg の onload", '<svg onload="alert(1)"></svg>'],
    ["form 要素", '<form action="https://example.com"><input name="q"></form>'],
    ["object / embed 要素", '<object data="x.swf"></object><embed src="x.swf">'],
    ["meta refresh", '<meta http-equiv="refresh" content="0;url=https://example.com">'],
    ["数式内の \\href", "$\\href{javascript:alert(1)}{x}$"],
  ];

  test.each(cases)("%s を除去する", (_, markdown) => {
    const html = render(markdown);

    expect(html).not.toMatch(/<script|<iframe|<style|<svg|<form|<object|<embed|<meta/i);
    expect(html).not.toMatch(/\son[a-z]+=/i);
    expect(html).not.toMatch(/(href|src)="(javascript|data):/i);
  });

  test("イベントハンドラだけを落として img 自体は残す", () => {
    const html = render('<img src="x.png" onerror="alert(1)">');
    expect(html).toContain('<img src="x.png">');
    expect(html).not.toContain("onerror");
  });

  test("javascript: の href を持つリンクは href だけを落とす", () => {
    expect(render('<a href="javascript:alert(1)">x</a>')).toBe("<p><a>x</a></p>");
  });

  test("コードブロックの言語名で属性を閉じられない", () => {
    const html = render(['```"><script>alert(1)</script>', "x", "```"].join("\n"));

    expect(html).toStartWith('<pre><code class="hljs language-&#x22;>');
    expect(html).not.toContain('"><script>');
  });
});
