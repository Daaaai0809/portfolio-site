import { z } from "zod";
import { idSchema } from "./id";

/** 画像の種別。R2 のオブジェクトキーの接頭辞になる */
export const IMAGE_KINDS = ["careers", "technologies", "products", "blogs"] as const;
export const imageKindSchema = z.enum(IMAGE_KINDS);
export type ImageKind = z.infer<typeof imageKindSchema>;

/** アップロードを許可する形式 (Content-Type → 拡張子) */
export const IMAGE_EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
} as const;
export type ImageContentType = keyof typeof IMAGE_EXTENSIONS;
export type ImageExtension = (typeof IMAGE_EXTENSIONS)[ImageContentType];
export const IMAGE_CONTENT_TYPES = Object.keys(IMAGE_EXTENSIONS) as ImageContentType[];
export const imageContentTypeSchema = z.enum(
  IMAGE_CONTENT_TYPES as [ImageContentType, ...ImageContentType[]],
);

/** アップロードできる画像の最大サイズ (bytes) */
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

/** キーに使う UUID v7 と拡張子のパターン (正規表現の文字列) */
export const UUID_V7_PATTERN =
  "[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const IMAGE_EXTENSION_PATTERN = `(${Object.values(IMAGE_EXTENSIONS).join("|")})`;
const INVALID_KEY = "画像のキーの形式が正しくありません";

/**
 * R2 のオブジェクトキー `{種別}/{UUID v7}.{拡張子}` (例: `careers/0193....png`)。DB にはキーのみを保存する
 */
export const imageKeySchema = z
  .string()
  .regex(
    new RegExp(`^(${IMAGE_KINDS.join("|")})/${UUID_V7_PATTERN}\\.${IMAGE_EXTENSION_PATTERN}$`),
    INVALID_KEY,
  );
export type ImageKey = z.infer<typeof imageKeySchema>;

/**
 * Product のサムネイルの R2 のオブジェクトキー `product/thumbnail/{Product の ID}/{UUID v7}.{拡張子}`
 * NOTE: 概要に挿入する画像・動画は imageKeySchema の種別 products (`products/{UUID v7}.{拡張子}`) で、これとは別の場所に置く
 */
export const productThumbnailKeySchema = z
  .string()
  .regex(
    new RegExp(
      `^product/thumbnail/${UUID_V7_PATTERN}/${UUID_V7_PATTERN}\\.${IMAGE_EXTENSION_PATTERN}$`,
    ),
    INVALID_KEY,
  );

/** 画像の中身 (空でなく、最大サイズ以下) */
const imageDataSchema = z
  .instanceof(ArrayBuffer)
  .refine((data) => data.byteLength > 0, "ファイルが空です")
  .refine(
    (data) => data.byteLength <= MAX_IMAGE_SIZE,
    `ファイルサイズは ${MAX_IMAGE_SIZE / 1024 / 1024}MB 以下にしてください`,
  );

/** 画像アップロードの入力 (admin → AdminService)。中身の検証 (形式・SVG の安全性) は web 側で行う */
export const imageUploadInputSchema = z.object({
  kind: imageKindSchema,
  contentType: imageContentTypeSchema,
  data: imageDataSchema,
});
export type ImageUploadInput = z.input<typeof imageUploadInputSchema>;

/** Product のサムネイルのアップロードの入力 (admin → AdminService)。Product を作成する前でも、これから使う ID を指定して保存できる */
export const productThumbnailUploadInputSchema = z.object({
  productId: idSchema,
  contentType: imageContentTypeSchema,
  data: imageDataSchema,
});
export type ProductThumbnailUploadInput = z.input<typeof productThumbnailUploadInputSchema>;
