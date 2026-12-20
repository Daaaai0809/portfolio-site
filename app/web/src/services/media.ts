import {
  appError,
  err,
  generateId,
  isVideoContentType,
  MEDIA_EXTENSIONS,
  mediaUploadInputSchema,
  ok,
  parseInput,
  type ImageContentType,
  type Result,
  type VideoContentType,
} from "@portfolio/schema";
import { imageUrl } from "../lib/image-url";
import type { ServiceContext } from "./context";
import { validateImageContent } from "./image";
import { runService } from "./result";

export type UploadedMedia = {
  /** R2 のオブジェクトキー (`{種別}/{UUID v7}.{拡張子}`) */
  key: string;
  /** 配信 URL */
  url: string;
};

/** 動画の形式を判定するのに読む先頭のバイト数 */
const VIDEO_SIGNATURE_LENGTH = 12;

const sizeMismatch = () =>
  err(
    appError("VALIDATION_ERROR", "ファイルのサイズが宣言と一致しません", {
      data: ["ファイルを読み込めませんでした。もう一度アップロードしてください"],
    }),
  );

const formatMismatch = (contentType: string) =>
  err(
    appError("VALIDATION_ERROR", "ファイルの中身が形式と一致しません", {
      data: [`${contentType} の動画ではありません`],
    }),
  );

/** 動画の先頭のバイト列が Content-Type と一致するか (mp4: 4 バイト目からの "ftyp" / webm: EBML のヘッダー) */
export const matchesVideoSignature = (
  contentType: VideoContentType,
  bytes: Uint8Array,
): boolean => {
  switch (contentType) {
    case "video/mp4":
      return [0x66, 0x74, 0x79, 0x70].every((byte, i) => bytes[4 + i] === byte);
    case "video/webm":
      return [0x1a, 0x45, 0xdf, 0xa3].every((byte, i) => bytes[i] === byte);
  }
};

const concat = (chunks: Uint8Array[]): Uint8Array => {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
};

/**
 * stream を最後まで読む。宣言したサイズ (size) を超えたら読むのをやめて null を返す
 * NOTE: 画像 (5MB まで) は中身を検証してから保存するため、すべて読み込む
 */
export const readAll = async (
  stream: ReadableStream<Uint8Array>,
  size: number,
): Promise<Uint8Array | null> => {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > size) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return total === size ? concat(chunks) : null;
};

/** stream の先頭から length バイト以上 (または最後まで) 読む。読んだ分はまとめて返す */
export const readHead = async (
  reader: ReadableStreamDefaultReader<Uint8Array>,
  length: number,
): Promise<Uint8Array> => {
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < length) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.byteLength;
  }
  return concat(chunks);
};

const saveImage = async (
  ctx: ServiceContext,
  key: string,
  contentType: ImageContentType,
  size: number,
  data: ReadableStream<Uint8Array>,
): Promise<Result<null>> => {
  const bytes = await readAll(data, size);
  if (!bytes) return sizeMismatch();
  const buffer = bytes.buffer as ArrayBuffer;
  const valid = validateImageContent(contentType, buffer);
  if (!valid.ok) return valid;
  await ctx.bucket.put(key, buffer, { httpMetadata: { contentType } });
  return ok(null);
};

/**
 * 動画は全体をメモリに読まず、先頭で形式を確かめてから R2 に流し込む
 * NOTE: R2 はストリームの長さが分かっている必要があるため FixedLengthStream を通す。
 *       実際のバイト数が size と違えば FixedLengthStream がエラーになり、保存されない
 */
const saveVideo = async (
  ctx: ServiceContext,
  key: string,
  contentType: VideoContentType,
  size: number,
  data: ReadableStream<Uint8Array>,
): Promise<Result<null>> => {
  const reader = data.getReader();
  const head = await readHead(reader, VIDEO_SIGNATURE_LENGTH);
  if (!matchesVideoSignature(contentType, head)) {
    await reader.cancel();
    return formatMismatch(contentType);
  }

  const { readable, writable } = new FixedLengthStream(size);
  const writer = writable.getWriter();
  const pump = (async () => {
    try {
      await writer.write(head);
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        await writer.write(value);
      }
      await writer.close();
    } catch (e) {
      await writer.abort(e).catch(() => {});
      await reader.cancel().catch(() => {});
      throw e;
    }
  })();
  const [put, pumped] = await Promise.allSettled([
    ctx.bucket.put(key, readable, { httpMetadata: { contentType } }),
    pump,
  ]);
  if (put.status === "rejected" || pumped.status === "rejected") {
    console.error(
      put.status === "rejected" ? put.reason : pumped.status === "rejected" && pumped.reason,
    );
    // NOTE: 書き込みの途中で失敗した場合に備えて、保存されかけたオブジェクトを消す
    await ctx.bucket.delete(key).catch(() => {});
    return sizeMismatch();
  }
  return ok(null);
};

/**
 * メディア (画像・動画) を検証して R2 に保存する。キーは `{種別}/{UUID v7}.{拡張子}`
 *
 * - 画像: 既存の画像と同じ検証 (先頭のバイト列・SVG の安全性) をしてから保存する
 * - 動画: 先頭のバイト列で形式を確かめ、全体をメモリに読まずに保存する
 */
export const uploadMedia = (ctx: ServiceContext, input: unknown): Promise<Result<UploadedMedia>> =>
  runService(async () => {
    const parsed = parseInput(mediaUploadInputSchema, input);
    if (!parsed.ok) {
      // NOTE: 受け取った stream を読まずに終えると送り元が待ち続けるため、取り消しておく
      const data = (input as { data?: unknown } | null)?.data;
      if (data instanceof ReadableStream) await data.cancel().catch(() => {});
      return parsed;
    }
    const { kind, contentType, size } = parsed.data;
    const data = parsed.data.data as unknown as ReadableStream<Uint8Array>;
    const key = `${kind}/${generateId()}.${MEDIA_EXTENSIONS[contentType]}`;
    const saved = isVideoContentType(contentType)
      ? await saveVideo(ctx, key, contentType, size, data)
      : await saveImage(ctx, key, contentType, size, data);
    if (!saved.ok) return saved;
    return ok({ key, url: imageUrl(ctx.assetsBaseUrl, key) });
  });
