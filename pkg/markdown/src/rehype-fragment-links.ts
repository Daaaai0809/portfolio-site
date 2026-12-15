import type { Root } from "hast";
import { visit } from "unist-util-visit";
import { sanitizeSchema } from "./sanitize-schema";

const prefix = sanitizeSchema.clobberPrefix ?? "";

/**
 * ページ内リンク (`#...`) の href に、rehype-sanitize が id に付けた接頭辞を付けて、リンク先と一致させる
 *
 * NOTE: rehype-sanitize は DOM clobbering を防ぐため id に接頭辞を付けるが、href は書き換えない。
 *       脚注や、生 HTML で id を付けた要素へのリンクが切れないよう、接頭辞付きの id が存在するリンクだけを書き換える。
 *       rehype-slug が後段で付ける見出しの id (接頭辞なし) へのリンクは、ここではまだ id が存在しないため書き換わらない
 */
export const rehypeFragmentLinks = () => (tree: Root) => {
  const ids = new Set<string>();
  visit(tree, "element", (node) => {
    const { id } = node.properties;
    if (typeof id === "string") ids.add(id);
  });

  visit(tree, "element", (node) => {
    if (node.tagName !== "a") return;

    const { href } = node.properties;
    if (typeof href !== "string" || !href.startsWith("#")) return;

    const target = `${prefix}${decodeFragment(href.slice(1))}`;
    if (href.startsWith(`#${prefix}`) || !ids.has(target)) return;

    node.properties.href = `#${target}`;
  });
};

const decodeFragment = (fragment: string) => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};
