import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { rehypeLinkCard } from "./link-card";
import { rehypeImageZoom, rehypeVideo } from "./media";
import { rehypeMediaLabel, remarkLabeledMedia } from "./media-label";
import { rehypeFragmentLinks } from "./rehype-fragment-links";
import { sanitizeSchema } from "./sanitize-schema";

// NOTE: rehype-sanitize の後に KaTeX・ハイライト・見出し ID を付ける。
//       これらが生成するマークアップ (KaTeX の inline style や MathML) は信頼できるため、sanitize で落とさないよう後段に置く
/** Markdown → HTML の変換 (目次の見出しの取り出し (headings.ts) でも同じ変換を使う) */
export const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkLabeledMedia)
  // NOTE: id の接頭辞 (user-content-) は rehype-sanitize が付けるため、remark-rehype 側では付けない (二重に付くのを防ぐ)
  .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
  .use(rehypeRaw)
  .use(rehypeSanitize, sanitizeSchema)
  // NOTE: 「URL だけの行」をリンクカードの目印にする。sanitize の後に置き、本文の HTML で目印を偽造できないようにする
  .use(rehypeLinkCard)
  // NOTE: ラベル付きの画像を、画像とラベルのまとまりにする。画像を <video>・ボタンに置き換える前に置く
  .use(rehypeMediaLabel)
  // NOTE: 画像の記法で書いた動画のファイルを <video> にする。sanitize の後に置き、許可した属性だけを付ける
  .use(rehypeVideo)
  // NOTE: 画像を押すと拡大表示できるようにする。sanitize の後に置き、本文の HTML から開閉の属性を書けないようにする
  .use(rehypeImageZoom)
  .use(rehypeFragmentLinks)
  .use(rehypeKatex)
  .use(rehypeHighlight)
  .use(rehypeSlug)
  .use(rehypeStringify)
  .freeze();

/**
 * Markdown (GFM + 数式) を sanitize 済みの HTML に変換する
 *
 * 「URL だけの行」は <div data-link-card="URL"> (中は通常のリンク) になる。Markdown コンポーネントが LinkCard に置き換える。
 * YouTube の動画の URL だけの行は埋め込み (iframe)、画像の記法で書いた動画のファイル (mp4 / webm) は <video> になる。
 * `!{ラベル}(URL)[説明]` と書いた画像・動画は、下にラベルを表示する。
 * 画像は押すと拡大表示する (ダイアログは本文の末尾に置く)
 */
export const markdownToHtml = (markdown: string): string =>
  String(markdownProcessor.processSync(markdown));
