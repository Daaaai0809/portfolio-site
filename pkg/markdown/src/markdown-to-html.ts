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
import { rehypeFootnoteLinks } from "./rehype-footnote-links";
import { sanitizeSchema } from "./sanitize-schema";

// NOTE: rehype-sanitize の後に KaTeX・ハイライト・見出し ID を付ける。
//       これらが生成するマークアップ (KaTeX の inline style や MathML) は信頼できるため、sanitize で落とさないよう後段に置く
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  // NOTE: id の接頭辞 (user-content-) は rehype-sanitize が付けるため、remark-rehype 側では付けない (二重に付くのを防ぐ)
  .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
  .use(rehypeRaw)
  .use(rehypeSanitize, sanitizeSchema)
  .use(rehypeFootnoteLinks)
  .use(rehypeKatex)
  .use(rehypeHighlight)
  .use(rehypeSlug)
  .use(rehypeStringify)
  .freeze();

/** Markdown (GFM + 数式) を sanitize 済みの HTML に変換する */
export const markdownToHtml = (markdown: string): string => String(processor.processSync(markdown));
