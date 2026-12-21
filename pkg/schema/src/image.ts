import { z } from "zod";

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

/**
 * R2 のオブジェクトキー `{種別}/{UUID v7}.{拡張子}` (例: `careers/0193....png`)。DB にはキーのみを保存する
 */
export const imageKeySchema = z
  .string()
  .regex(
    new RegExp(
      `^(${IMAGE_KINDS.join("|")})/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(${Object.values(IMAGE_EXTENSIONS).join("|")})$`,
    ),
    "画像のキーの形式が正しくありません",
  );
export type ImageKey = z.infer<typeof imageKeySchema>;

/** 画像アップロードの入力 (admin → AdminService)。中身の検証 (形式・SVG の安全性) は web 側で行う */
export const imageUploadInputSchema = z.object({
  kind: imageKindSchema,
  contentType: imageContentTypeSchema,
  data: z
    .instanceof(ArrayBuffer)
    .refine((data) => data.byteLength > 0, "ファイルが空です")
    .refine(
      (data) => data.byteLength <= MAX_IMAGE_SIZE,
      `ファイルサイズは ${MAX_IMAGE_SIZE / 1024 / 1024}MB 以下にしてください`,
    ),
});
export type ImageUploadInput = z.input<typeof imageUploadInputSchema>;
