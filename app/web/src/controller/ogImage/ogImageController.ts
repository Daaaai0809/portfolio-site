import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IOgImageInteractor, OgImageInput, OgImageOutput } from "../../usecase/ogImage";
import { type Audience, BaseController, type Permissions } from "../baseController";

/** ブラウザ・CDN 向けの Cache-Control。URL に編集日を含むため、同じ URL の画像は変わらない */
export const OG_IMAGE_CACHE_CONTROL = "public, max-age=31536000, immutable";

type OgImageMethod = "getBlogOgImage" | "getProductOgImage";

/** OGP 画像は公開サイト (/blog/:id/og.png・/products/:id/og.png のルート) から呼び出す */
const PERMISSIONS: Permissions<OgImageMethod> = {
  getBlogOgImage: ["public"],
  getProductOgImage: ["public"],
};

/** OGP 画像の入り口 */
@injectable()
export class OgImageController extends BaseController<OgImageMethod> {
  constructor(
    @inject(TOKENS.OG_IMAGE_INTERACTOR) private readonly interactor: IOgImageInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  getBlogOgImage(input: OgImageInput): Promise<Result<OgImageOutput>> {
    return this.valid("getBlogOgImage", () => this.interactor.getBlogOgImage(input));
  }

  getProductOgImage(input: OgImageInput): Promise<Result<OgImageOutput>> {
    return this.valid("getProductOgImage", () => this.interactor.getProductOgImage(input));
  }
}
