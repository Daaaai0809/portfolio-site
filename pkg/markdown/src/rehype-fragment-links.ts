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
    const { id, name } = node.properties;
    if (typeof id === "string") ids.add(id);
    // NOTE: ブラウザは <a name> もページ内リンクのリンク先として扱う
    if (node.tagName === "a" && typeof name === "string") ids.add(name);
  });

  visit(tree, "element", (node) => {
    if (node.tagName !== "a") return;

    const { href } = node.properties;
    if (typeof href !== "string" || !href.startsWith("#")) return;

    // NOTE: 既に存在する id を指すリンクはそのままにする。
    //       接頭辞で始まっていても、作者が書いた id には接頭辞が二重に付くため、存在しなければ下で照合する
    const fragment = href.slice(1);
    if (ids.has(fragment) || ids.has(decodeFragment(fragment))) return;

    // NOTE: 脚注の id は URI エンコードされたまま (例: fn-%E6%B3%A8) なので、エンコードされたままの形を先に照合する
    const target = [fragment, decodeFragment(fragment)]
      .map((candidate) => `${prefix}${candidate}`)
      .find((candidate) => ids.has(candidate));
    if (target === undefined) return;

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
