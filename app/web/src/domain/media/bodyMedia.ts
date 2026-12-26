import { MEDIA_EXTENSIONS, UUID_V7_PATTERN, VIDEO_KINDS } from "@portfolio/schema";

/**
 * 本文 (ブログの本文・Product の概要) に挿入したメディアのキー。`{blogs|products}/{UUID v7}.{拡張子}`
 * NOTE: 本文に挿入できる種別は、動画を置ける種別 (VIDEO_KINDS) と同じ
 */
const BODY_MEDIA_KEY = new RegExp(
  `(?<![\\w-])(?:${VIDEO_KINDS.join("|")})/${UUID_V7_PATTERN}\\.(?:${Object.values(MEDIA_EXTENSIONS).join("|")})(?!\\w)`,
  "g",
);

/**
 * Markdown の本文から、挿入されているメディアのキーを取り出す (重複は除く)
 * NOTE: キーの形式が一意に決まっているため、Markdown として解析せず正規表現で探す。
 *       画像の記法・HTML のタグ・参照形式のリンクなど、書き方によらず見つかる
 */
export const extractBodyMediaKeys = (markdown: string): string[] => [
  ...new Set(markdown.match(BODY_MEDIA_KEY) ?? []),
];

/** 本文に挿入するメディアの保存先 (キーの接頭辞) */
export const BODY_MEDIA_PREFIXES: readonly string[] = VIDEO_KINDS.map((kind) => `${kind}/`);

/** 本文に挿入するメディアのキーか */
export const isBodyMediaKey = (key: string): boolean => extractBodyMediaKeys(key)[0] === key;

/** 編集で本文から外されたメディアのキー (編集前の本文にあり、編集後の本文にないもの) */
export const findRemovedMediaKeys = (before: string, after: string): string[] => {
  const remaining = new Set(extractBodyMediaKeys(after));
  return extractBodyMediaKeys(before).filter((key) => !remaining.has(key));
};
