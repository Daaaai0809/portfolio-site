import type { ElementContent, Root, RootContent } from "hast";
import { extractor, urlOnlyLineOf } from "./link-card";

/** 前後の文字とつなげて読む要素。これ以外の要素 (段落・見出し・リストの項目など) の前後は空白で区切る */
const INLINE_TAGS = new Set([
  "a",
  "abbr",
  "b",
  "code",
  "del",
  "em",
  "i",
  "ins",
  "kbd",
  "mark",
  "s",
  "span",
  "strong",
  "sub",
  "sup",
]);

const textOf = (node: RootContent | ElementContent): string => {
  if (node.type === "text") return node.value;
  // NOTE: コードブロックは文章として読めないため除く
  if (node.type !== "element" || node.tagName === "pre") return "";
  const text = node.children.map(textOf).join("");
  return INLINE_TAGS.has(node.tagName) ? text : ` ${text} `;
};

/**
 * Markdown から記法を除いたテキストを取り出す (説明文などに使う。改行・連続する空白は 1 つの空白にまとめる)
 *
 * 画像・コードブロックと、リンクカードや動画になる「URL だけの行」は含めない
 */
export const extractPlainText = (markdown: string): string => {
  const tree = extractor.runSync(extractor.parse(markdown)) as Root;
  return tree.children
    .filter((node) => node.type !== "element" || !urlOnlyLineOf(node))
    .map(textOf)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
};
