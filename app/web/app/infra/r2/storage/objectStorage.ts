import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { IStorage } from "../../../domain/storage/storage";
import { imageUrl } from "../../../lib/image-url";

/** R2 に保存したファイル。配信 URL は R2 のカスタムドメイン (CDN) から作る */
@injectable()
export class ObjectStorage implements IStorage {
  constructor(
    @inject(TOKENS.STORAGE_BUCKET) private readonly bucket: R2Bucket,
    @inject(TOKENS.ASSETS_BASE_URL) private readonly assetsBaseUrl: string,
  ) {}

  async exists(key: string): Promise<boolean> {
    return (await this.bucket.head(key)) !== null;
  }

  async delete(key: string): Promise<void> {
    await this.bucket.delete(key);
  }

  getUrl(key: string): string {
    return imageUrl(this.assetsBaseUrl, key);
  }
}
