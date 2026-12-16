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
const UNSAFE_SVG_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /<\s*script\b/i, label: "<script>" },
  { pattern: /<\s*foreignObject\b/i, label: "<foreignObject>" },
  { pattern: /<\s*(iframe|embed|object)\b/i, label: "<iframe> / <embed> / <object>" },
  { pattern: /\son[a-z]+\s*=/i, label: "on* 属性 (イベントハンドラ)" },
  { pattern: /(java|vb)script\s*:/i, label: "javascript: URL" },
  { pattern: /data\s*:\s*text\/html/i, label: "data:text/html URL" },
  { pattern: /<!ENTITY\b/i, label: "<!ENTITY>" },
];

/** SVG に危険な要素が含まれていれば、その内容を返す */
const findUnsafeSvg = (bytes: Uint8Array): string | null => {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "UTF-8 のテキストではありません";
  }
  if (!/<svg[\s>]/i.test(text)) return "<svg> 要素がありません";
  return UNSAFE_SVG_PATTERNS.find(({ pattern }) => pattern.test(text))?.label ?? null;
};

/** ファイルの中身が Content-Type どおりの安全な画像か検証する */
const validateImageContent = (contentType: ImageContentType, data: ArrayBuffer): Result<null> => {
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
