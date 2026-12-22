import type { Element, ElementContent, Root } from "hast";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { parseYouTubeUrl, youTubeEmbed } from "./media";
import { remarkLabeledMedia } from "./media-label";
import { sanitizeSchema } from "./sanitize-schema";

/** リンクカードの目印の属性。Markdown コンポーネントがこの要素を LinkCard に置き換える */
export const LINK_CARD_ATTRIBUTE = "data-link-card";

const isHttpUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

/** URL を正規化する (日本語などは百分率エンコードされる)。URL でなければ undefined */
const normalizeUrl = (value: string): string | undefined => {
  try {
    return new URL(value).href;
  } catch {
    return undefined;
  }
};

const textOf = (node: ElementContent): string =>
  node.type === "text"
    ? node.value
    : node.type === "element"
      ? node.children.map(textOf).join("")
      : "";

/**
 * 「URL だけの行」(最上位の段落で、中身が URL と同じ文字のリンク 1 つだけ) なら、その URL を返す
 *
 * 例: 段落に `https://example.com` / `<https://example.com>` だけを書いた行。文中のリンクや [文字](URL)、属性を持つ段落は対象外
 */
export const urlOnlyLineOf = (node: ElementContent): string | undefined => {
  if (node.type !== "element" || node.tagName !== "p") return undefined;
  // NOTE: id 等の属性を持つ段落 (本文の HTML で <p id="..."> と書いたもの) は、ページ内リンクの行き先が消えないようリンクカードにしない
  if (Object.keys(node.properties).length > 0) return undefined;
  const children = node.children.filter(
    (child) => !(child.type === "text" && child.value.trim() === ""),
  );
  const [link] = children;
  if (children.length !== 1 || link?.type !== "element" || link.tagName !== "a") return undefined;
  // NOTE: href 以外の属性 (id / name 等) を持つリンクも、ページ内リンクの行き先が消えないようリンクカードにしない
  if (Object.keys(link.properties).some((name) => name !== "href")) return undefined;
  const href = link.properties.href;
  // NOTE: href は百分率エンコードされ (例: /日本語 → /%E6%97%A5...)、リンクの文字は元のままになるため、正規化して比べる
  if (typeof href !== "string" || !isHttpUrl(href)) return undefined;
  const text = textOf(link).trim();
  if (text !== href && normalizeUrl(text) !== normalizeUrl(href)) return undefined;
  return href;
};

/** 「URL だけの行」のうちリンクカードにする URL (YouTube の動画は埋め込みにするため除く) */
const linkCardUrlOf = (node: ElementContent): string | undefined => {
  const url = urlOnlyLineOf(node);
  return url && !parseYouTubeUrl(url) ? url : undefined;
};

/**
 * 「URL だけの行」をリンクカードの目印 (<div data-link-card="URL">) に置き換える rehype プラグイン
 * YouTube の動画の URL だけの行は、動画の埋め込み (<div data-youtube><iframe></div>) に置き換える
 *
 * NOTE: rehype-sanitize の後に置く。sanitize で本文の HTML に書かれた data-link-card は落とされるため、目印はこのプラグインが付けたものだけになる。
 *       中のリンクは残すため、Markdown コンポーネントを使わずに HTML を表示しても通常のリンクになる
 */
export const rehypeLinkCard = () => (tree: Root) => {
  tree.children = tree.children.map((node) => {
    if (node.type !== "element") return node;
    const url = urlOnlyLineOf(node);
    if (!url) return node;
    // NOTE: YouTube の動画の URL だけの行は、リンクカードの代わりに動画を埋め込む
    const video = parseYouTubeUrl(url);
    if (video) return youTubeEmbed(video);
    const card: Element = {
      type: "element",
      tagName: "div",
      properties: { dataLinkCard: url },
      children: node.children,
    };
    return card;
  });
};

// NOTE: 抽出は HTML の生成と同じ判定を使うため、sanitize までの同じ流れで hast を作る (KaTeX・ハイライト等は不要なので省く)
export const extractor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkLabeledMedia)
  .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
  .use(rehypeRaw)
  .use(rehypeSanitize, sanitizeSchema)
  .freeze();

/**
 * Markdown から「URL だけの行」の URL を取り出す (重複は除く)
 *
 * 表示する前にこの URL の OGP を取得し、Markdown コンポーネントの linkCards に渡す
 */
export const extractLinkCardUrls = (markdown: string): string[] => {
  const tree = extractor.runSync(extractor.parse(markdown)) as Root;
  const urls = tree.children
    .map((node) => (node.type === "element" ? linkCardUrlOf(node) : undefined))
    .filter((url): url is string => url !== undefined);
  return [...new Set(urls)];
};

export type HtmlSegment = { type: "html"; html: string } | { type: "linkCard"; url: string };

const NAMED_REFERENCES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
};

/**
 * 目印の属性値の文字参照を戻す
 * NOTE: 1 回の置換でまとめて戻す。順に置換すると、&#x26;quot; (URL 中の &quot; という文字列) が " になるように二重に戻してしまう
 */
const decodeAttribute = (value: string): string =>
  value.replace(
    /&(?:#x([0-9a-f]+)|#(\d+)|(amp|quot|apos|lt|gt));/gi,
    (reference, hex?: string, dec?: string, name?: string) => {
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      if (dec) return String.fromCodePoint(Number.parseInt(dec, 10));
      return (name && NAMED_REFERENCES[name.toLowerCase()]) ?? reference;
    },
  );

// NOTE: rehypeLinkCard が出力する目印。中は通常のリンク 1 つだけで、div は入れ子にならない
const LINK_CARD_PATTERN = new RegExp(`<div ${LINK_CARD_ATTRIBUTE}="([^"]*)">[\\s\\S]*?</div>`, "g");

/**
 * markdownToHtml の HTML を、通常の HTML とリンクカードの目印に分ける
 *
 * Markdown コンポーネントが目印の位置に LinkCard を描画するために使う。http / https 以外の URL の目印は HTML のまま残す
 */
export const splitLinkCards = (html: string): HtmlSegment[] => {
  const segments: HtmlSegment[] = [];
  let last = 0;
  for (const match of html.matchAll(LINK_CARD_PATTERN)) {
    const url = decodeAttribute(match[1] ?? "");
    if (!isHttpUrl(url)) continue;
    if (match.index > last) segments.push({ type: "html", html: html.slice(last, match.index) });
    segments.push({ type: "linkCard", url });
    last = match.index + match[0].length;
  }
  if (last < html.length) segments.push({ type: "html", html: html.slice(last) });
  return segments;
};
