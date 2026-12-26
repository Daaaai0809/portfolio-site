import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import {
  type IStorage,
  type StoredFile,
  StoredSizeMismatchError,
} from "../../../domain/storage/storage";

/** R2 に保存したファイル。配信 URL は R2 のカスタムドメイン (CDN) から作る */
@injectable()
export class ObjectStorage implements IStorage {
  constructor(
    @inject(TOKENS.STORAGE_BUCKET) private readonly bucket: R2Bucket,
    @inject(TOKENS.ASSETS_BASE_URL) private readonly assetsBaseUrl: string,
  ) {}

  /** NOTE: R2 の list は 1 回に返す件数に上限があるため、truncated でなくなるまで続きを取得する */
  async list(prefix: string): Promise<StoredFile[]> {
    const files: StoredFile[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.bucket.list({ prefix, cursor });
      files.push(...page.objects.map(({ key, uploaded }) => ({ key, uploadedAt: uploaded })));
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return files;
  }

  async exists(key: string): Promise<boolean> {
    return (await this.bucket.head(key)) !== null;
  }

  async put(key: string, data: Uint8Array, contentType: string): Promise<void> {
    await this.bucket.put(key, data, { httpMetadata: { contentType } });
  }

  /**
   * NOTE: R2 はストリームの長さが分かっている必要があるため FixedLengthStream を通す。
   *       実際のバイト数が size と違えば FixedLengthStream がエラーになり、保存されない
   */
  async putStream(
    key: string,
    data: ReadableStream<Uint8Array>,
    size: number,
    contentType: string,
  ): Promise<void> {
    const { readable, writable } = new FixedLengthStream(size);
    const [put, piped] = await Promise.allSettled([
      this.bucket.put(key, readable, { httpMetadata: { contentType } }),
      data.pipeTo(writable),
    ]);
    if (put.status === "fulfilled" && piped.status === "fulfilled") return;
    // NOTE: 書き込みの途中で失敗した場合に備えて、保存されかけたオブジェクトを消す
    await this.bucket.delete(key).catch(() => {});
    throw new StoredSizeMismatchError(key, {
      cause: put.status === "rejected" ? put.reason : (piped as PromiseRejectedResult).reason,
    });
  }

  async delete(key: string): Promise<void> {
    await this.bucket.delete(key);
  }

  /** R2 のカスタムドメイン (ASSETS_BASE_URL) の下の URL。キーの各セグメントは URL エンコードする */
  getUrl(key: string): string {
    return `${this.assetsBaseUrl.replace(/\/+$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }
}
