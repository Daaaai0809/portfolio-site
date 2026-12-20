import {
  generateId,
  type ImageContentType,
  type ImageKind,
  MEDIA_EXTENSIONS,
  type MediaContentType,
  type VideoContentType,
} from "@portfolio/schema";

/**
 * メディア (画像・動画) の保存先のキー。`{種別}/{UUID v7}.{拡張子}`
 * DB にはこの値を保存し、配信 URL は保存先 (IStorage.getUrl) から作る
 */
export const mediaKey = (kind: ImageKind, contentType: MediaContentType): string =>
  `${kind}/${generateId()}.${MEDIA_EXTENSIONS[contentType]}`;

// ---- 画像 ----

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0): boolean =>
  signature.every((byte, i) => bytes[offset + i] === byte);

const ascii = (text: string): number[] => [...text].map((c) => c.charCodeAt(0));

/** 画像の先頭のバイト列が Content-Type と一致するか (SVG はテキストのため判定しない) */
const matchesImageSignature = (contentType: ImageContentType, bytes: Uint8Array): boolean => {
  switch (contentType) {
    case "image/png":
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/jpeg":
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case "image/webp":
      return startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8);
    case "image/svg+xml":
      return true;
  }
};

// NOTE: <img> 以外 (直接開く・<object> で埋め込む等) で表示されたときにスクリプトが動かないよう、スクリプトを実行できる要素・属性を含む SVG を拒否する
// Workers には XML パーサーがないため、名前空間の接頭辞 (`<s:script>` 等) と文字参照 (`&#106;avascript:` 等) を考慮したパターンで判定する
/**
 * 要素名・属性名に付く名前空間の接頭辞 (`s:` / `xlink:` など)
 * NOTE: XML の名前には非 ASCII 文字 (`é:` 等) も使えるため、名前の区切りになる文字以外はすべて接頭辞として扱う
 */
const PREFIX = String.raw`(?:[^\s<>/="':]+:)?`;
const element = (names: string) => new RegExp(String.raw`<\s*${PREFIX}(?:${names})(?=[\s/>])`, "i");

const UNSAFE_SVG_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: element("script"), label: "<script>" },
  { pattern: element("foreignObject"), label: "<foreignObject>" },
  {
    pattern: element("iframe|embed|object|handler|listener"),
    label: "<iframe> / <embed> / <object> / <handler> / <listener>",
  },
  {
    pattern: new RegExp(String.raw`[\s"'/]${PREFIX}on[a-z]+\s*=`, "i"),
    label: "on* 属性 (イベントハンドラ)",
  },
  { pattern: /<!ENTITY\b/i, label: "<!ENTITY>" },
];

/** URL として解釈されたときに危険なスキーム (空白・制御文字を除いた後の文字列で判定する) */
const UNSAFE_URL_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /(?:java|vb)script:/i, label: "javascript: URL" },
  // NOTE: ラスター画像以外の data: URL (text/html や image/svg+xml) は中身のスクリプトが動く可能性があるため拒否する
  { pattern: /data:(?!image\/(?:png|jpeg|gif|webp)[;,])/i, label: "data: URL (ラスター画像以外)" },
];

const XML_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** 文字参照 (`&#106;` / `&#x6A;`) と XML の定義済み実体参照を展開する */
const decodeReferences = (text: string): string =>
  text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));?/gi, (match, dec, hex, name) => {
    if (name) return XML_ENTITIES[name.toLowerCase()] ?? match;
    const codePoint = dec ? Number.parseInt(dec, 10) : Number.parseInt(hex, 16);
    return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
  });

/** SVG に危険な要素が含まれていれば、その内容を返す */
const findUnsafeSvg = (bytes: Uint8Array): string | null => {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "UTF-8 のテキストではありません";
  }
  if (!new RegExp(String.raw`<\s*${PREFIX}svg[\s>]`, "i").test(text))
    return "<svg> 要素がありません";

  const unsafeMarkup = UNSAFE_SVG_PATTERNS.find(({ pattern }) => pattern.test(text));
  if (unsafeMarkup) return unsafeMarkup.label;

  // NOTE: ブラウザは URL の空白・制御文字を無視するため (`java\tscript:` 等)、取り除いてから判定する
  // eslint-disable-next-line no-control-regex
  const compact = decodeReferences(text).replace(/[\u0000- ]/g, "");
  return UNSAFE_URL_PATTERNS.find(({ pattern }) => pattern.test(compact))?.label ?? null;
};

/** ファイルの中身の問題 */
export type MediaContentProblem =
  /** 中身が Content-Type の形式と一致しない */
  | { type: "format-mismatch" }
  /** SVG に使用できない内容 (スクリプトなど) が含まれている */
  | { type: "unsafe-svg"; detail: string };

/** 画像の中身が Content-Type どおりの安全な画像か確かめる。問題がなければ null */
export const findImageContentProblem = (
  contentType: ImageContentType,
  bytes: Uint8Array,
): MediaContentProblem | null => {
  if (!matchesImageSignature(contentType, bytes)) return { type: "format-mismatch" };
  if (contentType === "image/svg+xml") {
    const unsafe = findUnsafeSvg(bytes);
    if (unsafe) return { type: "unsafe-svg", detail: unsafe };
  }
  return null;
};

// ---- 動画 ----

/** 動画の形式を判定するのに読む先頭のバイト数 */
export const VIDEO_SIGNATURE_LENGTH = 12;

/** 動画の先頭のバイト列が Content-Type と一致するか (mp4: 4 バイト目からの "ftyp" / webm: EBML のヘッダー) */
export const matchesVideoSignature = (
  contentType: VideoContentType,
  bytes: Uint8Array,
): boolean => {
  switch (contentType) {
    case "video/mp4":
      return startsWith(bytes, ascii("ftyp"), 4);
    case "video/webm":
      return startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
  }
};
