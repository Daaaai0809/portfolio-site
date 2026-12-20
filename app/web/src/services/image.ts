import {
  appError,
  err,
  generateId,
  IMAGE_EXTENSIONS,
  imageKeySchema,
  imageUploadInputSchema,
  ok,
  type ImageContentType,
  type ImageKey,
  type Result,
} from "@portfolio/schema";
import { imageUrl } from "../lib/image-url";
import type { ServiceContext } from "./context";
import { runService, withInput } from "./result";

export type UploadedImage = {
  /** R2 のオブジェクトキー。DB にはこの値を保存する */
  key: ImageKey;
  /** 配信 URL */
  url: string;
};

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0): boolean =>
  signature.every((byte, i) => bytes[offset + i] === byte);

const ascii = (text: string): number[] => [...text].map((c) => c.charCodeAt(0));

/** ファイルの先頭のバイト列が Content-Type と一致するか */
const matchesSignature = (contentType: ImageContentType, bytes: Uint8Array): boolean => {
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
  const compact = decodeReferences(text).replace(/[\u0000-\u0020]/g, "");
  return UNSAFE_URL_PATTERNS.find(({ pattern }) => pattern.test(compact))?.label ?? null;
};

/** ファイルの中身が Content-Type どおりの安全な画像か検証する */
export const validateImageContent = (
  contentType: ImageContentType,
  data: ArrayBuffer,
): Result<null> => {
  const bytes = new Uint8Array(data);
  if (!matchesSignature(contentType, bytes)) {
    return err(
      appError("VALIDATION_ERROR", "ファイルの中身が形式と一致しません", {
        data: [`${contentType} の画像ではありません`],
      }),
    );
  }
  if (contentType === "image/svg+xml") {
    const unsafe = findUnsafeSvg(bytes);
    if (unsafe) {
      return err(
        appError("VALIDATION_ERROR", "SVG に使用できない内容が含まれています", {
          data: [`使用できない内容: ${unsafe}`],
        }),
      );
    }
  }
  return ok(null);
};

/**
 * 画像を検証して R2 に保存する。キーは `{種別}/{UUID v7}.{拡張子}`
 * 差し替え時は、新しい画像を保存 → DB のキーを更新 → deleteImage で古い画像を削除 の順に行う
 */
export const uploadImage = (ctx: ServiceContext, input: unknown): Promise<Result<UploadedImage>> =>
  withInput(imageUploadInputSchema, input, async ({ kind, contentType, data }) => {
    const valid = validateImageContent(contentType, data);
    if (!valid.ok) return valid;

    const key: ImageKey = `${kind}/${generateId()}.${IMAGE_EXTENSIONS[contentType]}`;
    await ctx.bucket.put(key, data, { httpMetadata: { contentType } });
    return ok({ key, url: imageUrl(ctx.assetsBaseUrl, key) });
  });

/** R2 から画像を削除する。キーが未設定 (null / undefined) なら何もしない */
export const deleteImage = (
  ctx: ServiceContext,
  key: string | null | undefined,
): Promise<Result<null>> =>
  runService(async () => {
    if (key == null) return ok(null);
    const parsed = imageKeySchema.safeParse(key);
    if (!parsed.success) {
      return err(
        appError("VALIDATION_ERROR", "画像のキーの形式が正しくありません", { key: [key] }),
      );
    }
    await ctx.bucket.delete(parsed.data);
    return ok(null);
  });

/** 画像の配信 URL (未設定ならデフォルトアイコン) */
export const getImageUrl = (ctx: ServiceContext, key: string | null | undefined): string =>
  imageUrl(ctx.assetsBaseUrl, key);
