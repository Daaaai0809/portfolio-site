import { extractPlainText } from "@portfolio/markdown";

/** og:description の最大の文字数。超えた分は … で省略する */
export const OG_DESCRIPTION_MAX_LENGTH = 120;

/** Markdown から og:description の文字を作る (記法を除いたテキストの先頭) */
export const toOgDescription = (markdown: string): string => {
  const text = [...extractPlainText(markdown)];
  return text.length <= OG_DESCRIPTION_MAX_LENGTH
    ? text.join("")
    : `${text
        .slice(0, OG_DESCRIPTION_MAX_LENGTH - 1)
        .join("")
        .trimEnd()}…`;
};
