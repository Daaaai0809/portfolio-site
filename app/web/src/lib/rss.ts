/** フィードに載せる 1 件 */
export type RssItem = {
  title: string;
  /** ページの絶対 URL。guid にも使うため、内容を編集しても変わらないものにする */
  url: string;
  publishedAt: Date | null;
  categories: readonly string[];
  /** 要約 (プレーンテキスト)。省略すると載せない */
  description?: string;
  /** 本文の HTML。省略すると載せない */
  contentHtml?: string;
};

export type RssChannel = {
  title: string;
  description: string;
  /** フィードの元のページの絶対 URL */
  url: string;
  /** フィード自身の絶対 URL */
  feedUrl: string;
  items: readonly RssItem[];
};

// NOTE: XML 1.0 では文字参照にしても書けない文字 (制御文字・対になっていないサロゲートなど)。残すとフィード全体が読めなくなるため除く
const INVALID_XML_CHARACTERS = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const escapeXml = (value: string): string =>
  value.replace(INVALID_XML_CHARACTERS, "").replace(/[&<>"]/g, (c) => ESCAPES[c] ?? c);

const element = (name: string, value: string): string => `<${name}>${escapeXml(value)}</${name}>`;

const toItem = ({
  title,
  url,
  publishedAt,
  categories,
  description,
  contentHtml,
}: RssItem): string =>
  [
    "<item>",
    element("title", title),
    element("link", url),
    `<guid isPermaLink="true">${escapeXml(url)}</guid>`,
    // NOTE: toUTCString は RSS の日時の形式 (RFC 822) で返す
    ...(publishedAt ? [element("pubDate", publishedAt.toUTCString())] : []),
    ...categories.map((category) => element("category", category)),
    ...(description === undefined ? [] : [element("description", description)]),
    // NOTE: HTML は CDATA にせずエスケープする (本文に ]]> があっても壊れない)
    ...(contentHtml === undefined ? [] : [element("content:encoded", contentHtml)]),
    "</item>",
  ].join("\n");

/** RSS 2.0 の XML を組み立てる */
export const toRssXml = ({ title, description, url, feedUrl, items }: RssChannel): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    "<channel>",
    element("title", title),
    element("link", url),
    element("description", description),
    element("language", "ja"),
    `<atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items.map(toItem),
    "</channel>",
    "</rss>",
    "",
  ].join("\n");
