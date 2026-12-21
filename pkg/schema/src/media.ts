import { z } from "zod";
import { IMAGE_EXTENSIONS, IMAGE_KINDS, imageKindSchema, MAX_IMAGE_SIZE } from "./image";

/** アップロードを許可する動画の形式 (Content-Type → 拡張子) */
export const VIDEO_EXTENSIONS = {
  "video/mp4": "mp4",
  "video/webm": "webm",
} as const;
export type VideoContentType = keyof typeof VIDEO_EXTENSIONS;

/** アップロードを許可するメディア (画像・動画) の形式 (Content-Type → 拡張子) */
export const MEDIA_EXTENSIONS = { ...IMAGE_EXTENSIONS, ...VIDEO_EXTENSIONS } as const;
export type MediaContentType = keyof typeof MEDIA_EXTENSIONS;
export type MediaExtension = (typeof MEDIA_EXTENSIONS)[MediaContentType];
export const MEDIA_CONTENT_TYPES = Object.keys(MEDIA_EXTENSIONS) as MediaContentType[];
export const mediaContentTypeSchema = z.enum(
  MEDIA_CONTENT_TYPES as [MediaContentType, ...MediaContentType[]],
  { error: "対応していない形式です (画像: PNG / JPEG / WebP / SVG、動画: MP4 / WebM)" },
);

/** アップロードできる動画の最大サイズ (bytes) */
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

/** 動画を置ける種別 (画像以外のメディアはブログの本文・Product の概要でのみ使う) */
export const VIDEO_KINDS = [
  "blogs",
  "products",
] as const satisfies readonly (typeof IMAGE_KINDS)[number][];

export const isVideoContentType = (contentType: string): contentType is VideoContentType =>
  contentType in VIDEO_EXTENSIONS;

/** 形式ごとのアップロードできる最大サイズ (bytes) */
export const maxMediaSize = (contentType: MediaContentType): number =>
  isVideoContentType(contentType) ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

const megabytes = (bytes: number) => `${bytes / 1024 / 1024}MB`;

/**
 * ファイルの中身のストリーム (ReadableStream)
 * NOTE: pkg/schema は実行環境の型 (DOM / Workers) に依らないため、ReadableStream の型を使わず形で判定する
 */
export type ByteStream = { getReader(): unknown; cancel(reason?: unknown): Promise<void> };

const isByteStream = (value: unknown): value is ByteStream =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as ByteStream).getReader === "function" &&
  typeof (value as ByteStream).cancel === "function";

/**
 * メディアのアップロードの入力 (admin → AdminService)
 *
 * NOTE: Workers RPC の 1 回の上限 (32 MiB) を超える動画も送れるよう、中身は ReadableStream (byte stream) で渡す。
 *       size は宣言したサイズ (Content-Length)。保存先は size と実際のバイト数が一致しなければ保存しない。
 *       中身の検証 (形式・SVG の安全性) は web 側で行う
 */
export const mediaUploadInputSchema = z
  .object({
    kind: imageKindSchema,
    contentType: mediaContentTypeSchema,
    size: z.number().int().nonnegative(),
    data: z.custom<ByteStream>(isByteStream, "ファイルを読み込めません"),
  })
  .superRefine(({ kind, contentType, size }, ctx) => {
    if (isVideoContentType(contentType) && !(VIDEO_KINDS as readonly string[]).includes(kind)) {
      ctx.addIssue({
        code: "custom",
        path: ["contentType"],
        message: "この種別には動画を置けません",
      });
    }
    if (size === 0) {
      ctx.addIssue({ code: "custom", path: ["data"], message: "ファイルが空です" });
    } else if (size > maxMediaSize(contentType)) {
      ctx.addIssue({
        code: "custom",
        path: ["data"],
        message: `ファイルサイズは ${megabytes(maxMediaSize(contentType))} 以下にしてください`,
      });
    }
  });
export type MediaUploadInput = z.input<typeof mediaUploadInputSchema>;
