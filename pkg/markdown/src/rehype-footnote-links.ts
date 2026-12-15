import type { Root } from "hast";
import { visit } from "unist-util-visit";
import { sanitizeSchema } from "./sanitize-schema";

const prefix = sanitizeSchema.clobberPrefix ?? "";

/**
 * 脚注の参照リンク・戻りリンクの href に、rehype-sanitize が id に付けた接頭辞を付けて、リンク先と一致させる
 *
 * NOTE: rehype-sanitize は DOM clobbering を防ぐため id に接頭辞を付けるが、href は書き換えないため
 */
export const rehypeFootnoteLinks = () => (tree: Root) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "a") return;

    const { href, dataFootnoteRef, dataFootnoteBackref } = node.properties;
    if (dataFootnoteRef === undefined && dataFootnoteBackref === undefined) return;
    if (typeof href !== "string" || !href.startsWith("#") || href.startsWith(`#${prefix}`)) return;

    node.properties.href = `#${prefix}${href.slice(1)}`;
  });
};
