import type { Element, ElementContent, Root, RootContent } from "hast";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { isVideoUrl } from "./media";
import { rehypeMediaLabel, remarkLabeledMedia } from "./media-label";
import { rehypeFragmentLinks } from "./rehype-fragment-links";
import { sanitizeSchema } from "./sanitize-schema";

const replaceVideos = (nodes: (ElementContent | RootContent)[], inLink = false): void => {
  nodes.forEach((node, index) => {
    if (node.type !== "element") return;
    const { src, alt } = node.properties;
    if (node.tagName === "img" && typeof src === "string" && isVideoUrl(src)) {
      const text = { type: "text", value: typeof alt === "string" && alt ? alt : src } as const;
      const link: Element = {
        type: "element",
        tagName: "a",
        properties: { href: src },
        children: [text],
      };
      // NOTE: リンクの中には <a> を置けないため、文字だけにする
      nodes[index] = inLink ? text : link;
      return;
    }
    replaceVideos(node.children, inLink || node.tagName === "a");
  });
};

/** 画像の記法で書いた動画のファイルを、動画へのリンクにする (<video> を落とすリーダーでも開けるようにするため) */
const rehypeVideoLink = () => (tree: Root) => {
  replaceVideos(tree.children);
};

const URL_PROPERTIES = ["href", "src", "cite", "longDesc"] as const;

const toAbsolute = (value: string, baseUrl: string): string => {
  try {
    return new URL(value, baseUrl).href;
  } catch {
    return value;
  }
};

// NOTE: URL は空白までの文字で、末尾のカンマは区切り (URL の途中のカンマは URL の一部)。記述子 (1x・480w) の後のカンマには空白がなくてもよい
const SRCSET_CANDIDATE = /([^\s,](?:\S*[^\s,])?)([^,]*)(?:,|$)/g;

/** srcset (「URL 記述子」をカンマで並べたもの。<picture> の <source> が持つ) の URL を絶対 URL にする */
const toAbsoluteSrcSet = (value: string, baseUrl: string): string =>
  [...value.matchAll(SRCSET_CANDIDATE)]
    .map(([, url = "", descriptor = ""]) =>
      [toAbsolute(url, baseUrl), descriptor.trim()].filter(Boolean).join(" "),
    )
    .join(", ");

/** 相対 URL・ページ内リンク (`#...`) を、ページの URL を基準にした絶対 URL にする */
const rehypeAbsoluteUrls = (baseUrl: string) => (tree: Root) => {
  visit(tree, "element", ({ properties }) => {
    for (const name of URL_PROPERTIES) {
      const value = properties[name];
      if (typeof value === "string") properties[name] = toAbsolute(value, baseUrl);
    }
    if (typeof properties.srcSet === "string") {
      properties.srcSet = toAbsoluteSrcSet(properties.srcSet, baseUrl);
    }
  });
};

/**
 * Markdown を、RSS のフィードに載せる sanitize 済みの HTML に変換する
 *
 * サイトの CSS・JavaScript がない RSS リーダーでも読めるよう、markdownToHtml と違って次のようにする
 * - 数式は TeX の表記のまま `<code>` で出す (KaTeX の HTML は CSS がないと崩れるため)
 * - リンクカード・YouTube の動画になる「URL だけの行」と、動画のファイルは、通常のリンクにする
 * - ラベル付きの画像・動画は、改行を挟んで下にラベルを出す
 * - 画像の拡大表示・コードのハイライトは付けない
 * - 相対 URL・ページ内リンクは絶対 URL にする
 *
 * @param pageUrl 記事のページの絶対 URL (相対 URL の基準)
 */
export const markdownToFeedHtml = (markdown: string, pageUrl: string): string =>
  String(
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkLabeledMedia)
      .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
      .use(rehypeRaw)
      .use(rehypeSanitize, sanitizeSchema)
      .use(rehypeMediaLabel, { lineBreak: true })
      .use(rehypeVideoLink)
      .use(rehypeFragmentLinks)
      // NOTE: 見出しの id を、ページ内リンクの行き先であるサイトのページとそろえる
      .use(rehypeSlug)
      .use(rehypeAbsoluteUrls, pageUrl)
      .use(rehypeStringify)
      .processSync(markdown),
  ).trim();
