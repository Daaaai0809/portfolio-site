import type { Element, ElementContent, Root } from "hast";
import { visit } from "unist-util-visit";
import { markdownProcessor } from "./markdown-to-html";

/** 目次に使う見出し */
export type Heading = {
  /** 見出しのレベル (1〜) */
  depth: number;
  /** 見出しの id (本文の HTML の見出しに付く id。ページ内リンクの #id に使う) */
  id: string;
  /** 見出しの文字 */
  text: string;
};

/** 階層にした目次の項目 */
export type TocItem = Heading & { children: TocItem[] };

const textOf = (node: ElementContent | Element): string =>
  node.type === "text"
    ? node.value
    : node.type === "element"
      ? node.children.map(textOf).join("")
      : "";

/**
 * 本文の見出し (h1〜maxDepth) を出現順に取り出す
 *
 * markdownToHtml と同じ変換で取り出すため、id は本文の HTML の見出しの id と一致する
 */
export const extractHeadings = (markdown: string, maxDepth = 3): Heading[] => {
  const tree = markdownProcessor.runSync(markdownProcessor.parse(markdown)) as Root;
  const headings: Heading[] = [];
  visit(tree, "element", (node) => {
    const match = /^h([1-6])$/.exec(node.tagName);
    if (!match) return;
    const depth = Number(match[1]);
    const { id } = node.properties;
    const text = textOf(node).trim();
    if (depth > maxDepth || typeof id !== "string" || text === "") return;
    headings.push({ depth, id, text });
  });
  return headings;
};

/**
 * 見出しの並びを階層にする
 *
 * 直前の見出しより深い見出しはその子にする。レベルが飛んでいても (h1 の次が h3 など)、直前の浅い見出しの子にする
 */
export const toTocTree = (headings: readonly Heading[]): TocItem[] => {
  const root: TocItem[] = [];
  const stack: TocItem[] = [];
  for (const heading of headings) {
    const item: TocItem = { ...heading, children: [] };
    while (stack.length > 0 && (stack.at(-1) as TocItem).depth >= heading.depth) stack.pop();
    const parent = stack.at(-1);
    (parent ? parent.children : root).push(item);
    stack.push(item);
  }
  return root;
};
