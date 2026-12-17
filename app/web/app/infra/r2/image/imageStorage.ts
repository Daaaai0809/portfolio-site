import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { IImageStorage } from "../../../domain/image/imageStorage";
import { imageUrl } from "../../../lib/image-url";

/** R2 に保存した画像。配信 URL は R2 のカスタムドメイン (CDN) から作る */
@injectable()
export class ImageStorage implements IImageStorage {
  constructor(
    @inject(TOKENS.IMAGE_BUCKET) private readonly bucket: R2Bucket,
    @inject(TOKENS.ASSETS_BASE_URL) private readonly assetsBaseUrl: string,
  ) {}

  async exists(key: string): Promise<boolean> {
    return (await this.bucket.head(key)) !== null;
  }

  async delete(key: string): Promise<void> {
    await this.bucket.delete(key);
  }

  getUrl(key: string | null): string {
    return imageUrl(this.assetsBaseUrl, key);
  }
}
