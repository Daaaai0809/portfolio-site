import { describe, expect, test } from "bun:test";
import { extractHeadings, toTocTree } from "./headings";
import { markdownToHtml } from "./markdown-to-html";

describe("extractHeadings", () => {
  test("h1〜h3 の見出しを出現順に取り出す (h4 以降は除く)", () => {
    const markdown = "# 一\n\n本文\n\n## 二 `code`\n\n### 三\n\n#### 四\n\n## 二つ目";
    expect(extractHeadings(markdown)).toEqual([
      { depth: 1, id: "一", text: "一" },
      { depth: 2, id: "二-code", text: "二 code" },
      { depth: 3, id: "三", text: "三" },
      { depth: 2, id: "二つ目", text: "二つ目" },
    ]);
  });

  test("id は本文の HTML の見出しの id と一致する (同じ見出しには連番が付く)", () => {
    const markdown = "## 同じ\n\n## 同じ";
    const ids = extractHeadings(markdown).map((heading) => heading.id);
    expect(ids).toEqual(["同じ", "同じ-1"]);
    const html = markdownToHtml(markdown);
    for (const id of ids) expect(html).toContain(`id="${id}"`);
  });

  test("見出しがなければ空", () => {
    expect(extractHeadings("本文だけ")).toEqual([]);
  });
});

describe("toTocTree", () => {
  test("見出しのレベルで階層にする", () => {
    const tree = toTocTree([
      { depth: 1, id: "a", text: "A" },
      { depth: 2, id: "b", text: "B" },
      { depth: 3, id: "c", text: "C" },
      { depth: 2, id: "d", text: "D" },
      { depth: 1, id: "e", text: "E" },
    ]);
    expect(tree.map((item) => item.id)).toEqual(["a", "e"]);
    expect(tree[0]?.children.map((item) => item.id)).toEqual(["b", "d"]);
    expect(tree[0]?.children[0]?.children.map((item) => item.id)).toEqual(["c"]);
  });

  test("h1 がなく h2 から始まっても、h2 を最上位にする", () => {
    const tree = toTocTree([
      { depth: 2, id: "a", text: "A" },
      { depth: 3, id: "b", text: "B" },
      { depth: 2, id: "c", text: "C" },
    ]);
    expect(tree.map((item) => item.id)).toEqual(["a", "c"]);
    expect(tree[0]?.children.map((item) => item.id)).toEqual(["b"]);
  });
});
