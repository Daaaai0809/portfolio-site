import {
  appError,
  err,
  type ImageContentType,
  type ImageKey,
  imageKeySchema,
  imageUploadInputSchema,
  isVideoContentType,
  mediaUploadInputSchema,
  ok,
  parseInput,
  productThumbnailKeySchema,
  productThumbnailUploadInputSchema,
  type Result,
  type VideoContentType,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import {
  findImageContentProblem,
  type MediaContentProblem,
  matchesVideoSignature,
  mediaKey,
  VIDEO_SIGNATURE_LENGTH,
} from "../../domain/media/mediaContent";
import { productThumbnailKey } from "../../domain/product/thumbnail";
import { type IStorage, StoredSizeMismatchError } from "../../domain/storage/storage";
import { prependHead, readAll, readHead } from "./stream";
import type {
  ImageUploadContentInput,
  MediaUploadContentInput,
  ProductThumbnailUploadContentInput,
} from "./input";
import type { UploadedImageOutput, UploadedMediaOutput } from "./output";

export interface IMediaInteractor {
  /**
   * 画像を検証して保存する。キーは `{種別}/{UUID v7}.{拡張子}`
   * 差し替え時は、新しい画像を保存 → DB のキーを更新 → deleteImage で古い画像を削除 の順に行う
   */
  uploadImage(input: ImageUploadContentInput): Promise<Result<UploadedImageOutput>>;
  /**
   * Product のサムネイルの画像を検証して保存する。キーは `product/thumbnail/{Product の ID}/{UUID v7}.{拡張子}`
   * Product がまだ無くてもよい (作成と同時に登録するときは、これから使う ID を指定して先に保存する)
   */
  uploadProductThumbnail(
    input: ProductThumbnailUploadContentInput,
  ): Promise<Result<UploadedMediaOutput>>;
  /**
   * メディア (画像・動画) を検証して保存する。キーは `{種別}/{UUID v7}.{拡張子}`
   * - 画像: uploadImage と同じ検証 (先頭のバイト列・SVG の安全性) をしてから保存する
   * - 動画: 先頭のバイト列で形式を確かめ、全体をメモリに読まずに保存する
   */
  uploadMedia(input: MediaUploadContentInput): Promise<Result<UploadedMediaOutput>>;
  /** 画像を削除する。キーが未設定 (null / undefined) なら何もしない */
  deleteImage(key: string | null | undefined): Promise<Result<null>>;
}

const contentError = (problem: MediaContentProblem, contentType: string) =>
  problem.type === "format-mismatch"
    ? err(
        appError("VALIDATION_ERROR", "ファイルの中身が形式と一致しません", {
          data: [
            `${contentType} の${isVideoContentType(contentType) ? "動画" : "画像"}ではありません`,
          ],
        }),
      )
    : err(
        appError("VALIDATION_ERROR", "SVG に使用できない内容が含まれています", {
          data: [`使用できない内容: ${problem.detail}`],
        }),
      );

const sizeMismatch = () =>
  err(
    appError("VALIDATION_ERROR", "ファイルのサイズが宣言と一致しません", {
      data: ["ファイルを読み込めませんでした。もう一度アップロードしてください"],
    }),
  );

@injectable()
export class MediaInteractor implements IMediaInteractor {
  constructor(@inject(TOKENS.STORAGE) private readonly storage: IStorage) {}

  async uploadImage(input: ImageUploadContentInput): Promise<Result<UploadedImageOutput>> {
    const parsed = parseInput(imageUploadInputSchema, input);
    if (!parsed.ok) return parsed;
    const { kind, contentType, data } = parsed.data;
    const bytes = new Uint8Array(data);
    const problem = findImageContentProblem(contentType, bytes);
    if (problem) return contentError(problem, contentType);

    const key = mediaKey(kind, contentType) as ImageKey;
    await this.storage.put(key, bytes, contentType);
    return ok({ key, url: this.storage.getUrl(key) });
  }

  async uploadProductThumbnail(
    input: ProductThumbnailUploadContentInput,
  ): Promise<Result<UploadedMediaOutput>> {
    const parsed = parseInput(productThumbnailUploadInputSchema, input);
    if (!parsed.ok) return parsed;
    const { productId, contentType, data } = parsed.data;
    const bytes = new Uint8Array(data);
    const problem = findImageContentProblem(contentType, bytes);
    if (problem) return contentError(problem, contentType);

    const key = productThumbnailKey(productId, contentType);
    await this.storage.put(key, bytes, contentType);
    return ok({ key, url: this.storage.getUrl(key) });
  }

  async uploadMedia(input: MediaUploadContentInput): Promise<Result<UploadedMediaOutput>> {
    const parsed = parseInput(mediaUploadInputSchema, input);
    if (!parsed.ok) {
      // NOTE: 受け取った stream を読まずに終えると送り元が待ち続けるため、取り消しておく
      const data = (input as { data?: unknown } | null)?.data;
      if (data instanceof ReadableStream) await data.cancel().catch(() => {});
      return parsed;
    }
    const { kind, contentType, size } = parsed.data;
    const data = parsed.data.data as unknown as ReadableStream<Uint8Array>;
    const key = mediaKey(kind, contentType);
    const saved = isVideoContentType(contentType)
      ? await this.saveVideo(key, contentType, size, data)
      : await this.saveImage(key, contentType, size, data);
    if (!saved.ok) return saved;
    return ok({ key, url: this.storage.getUrl(key) });
  }

  async deleteImage(key: string | null | undefined): Promise<Result<null>> {
    if (key == null) return ok(null);
    const parsed = imageKeySchema.or(productThumbnailKeySchema).safeParse(key);
    if (!parsed.success) {
      return err(
        appError("VALIDATION_ERROR", "画像のキーの形式が正しくありません", { key: [key] }),
      );
    }
    await this.storage.delete(parsed.data);
    return ok(null);
  }

  /** 画像 (5MB まで) は中身を検証してから保存するため、すべて読み込む */
  private async saveImage(
    key: string,
    contentType: ImageContentType,
    size: number,
    data: ReadableStream<Uint8Array>,
  ): Promise<Result<null>> {
    const bytes = await readAll(data, size);
    if (!bytes) return sizeMismatch();
    const problem = findImageContentProblem(contentType, bytes);
    if (problem) return contentError(problem, contentType);
    await this.storage.put(key, bytes, contentType);
    return ok(null);
  }

  /** 動画は全体をメモリに読まず、先頭で形式を確かめてから保存先に流し込む */
  private async saveVideo(
    key: string,
    contentType: VideoContentType,
    size: number,
    data: ReadableStream<Uint8Array>,
  ): Promise<Result<null>> {
    const reader = data.getReader();
    const head = await readHead(reader, VIDEO_SIGNATURE_LENGTH);
    if (!matchesVideoSignature(contentType, head)) {
      await reader.cancel();
      return contentError({ type: "format-mismatch" }, contentType);
    }
    try {
      await this.storage.putStream(key, prependHead(head, reader), size, contentType);
    } catch (e) {
      if (!(e instanceof StoredSizeMismatchError)) throw e;
      console.error(e);
      return sizeMismatch();
    }
    return ok(null);
  }
}
