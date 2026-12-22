import { ok, parseInput, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { blogOgImagePath, productOgImagePath } from "../../domain/ogImage/ogImage";
import type { IOgImageCache } from "../../domain/ogImage/ogImageCache";
import type { IOgImageRenderer } from "../../domain/ogImage/ogImageRenderer";
import { type OgImageInput, ogImageInputSchema } from "./input";
import type { OgImageOutput } from "./output";

export interface IOgImageInteractor {
  /**
   * ブログ記事の OGP 画像を返す
   *
   * キャッシュにあればそれを返し、なければタイトルから生成して保存する。キーは記事 ID と編集日 (blogOgImagePath)
   * NOTE: 公開中の記事かどうかの確認と、記事 ID からタイトルを引く処理は呼び出し側 (/blog/:id/og.png のルート) で行う
   */
  getBlogOgImage(input: OgImageInput): Promise<Result<OgImageOutput>>;
  /** Product の OGP 画像を返す。キャッシュと呼び出し側の役割は getBlogOgImage と同じ (キーは productOgImagePath) */
  getProductOgImage(input: OgImageInput): Promise<Result<OgImageOutput>>;
}

/** 画像の対象ごとの違い */
type OgImageTarget = {
  /** 右下に描くページの種類 */
  label: string;
  /** 画像のパス (キャッシュのキー) */
  pathOf: (id: string, updatedAt: Date) => string;
};

const BLOG: OgImageTarget = { label: "Blog", pathOf: blogOgImagePath };
const PRODUCT: OgImageTarget = { label: "Product", pathOf: productOgImagePath };

@injectable()
export class OgImageInteractor implements IOgImageInteractor {
  constructor(
    @inject(TOKENS.OG_IMAGE_RENDERER) private readonly renderer: IOgImageRenderer,
    @inject(TOKENS.OG_IMAGE_CACHE) private readonly cache: IOgImageCache,
  ) {}

  getBlogOgImage(input: OgImageInput): Promise<Result<OgImageOutput>> {
    return this.getOgImage(BLOG, input);
  }

  getProductOgImage(input: OgImageInput): Promise<Result<OgImageOutput>> {
    return this.getOgImage(PRODUCT, input);
  }

  private async getOgImage(
    { label, pathOf }: OgImageTarget,
    input: OgImageInput,
  ): Promise<Result<OgImageOutput>> {
    const parsed = parseInput(ogImageInputSchema, input);
    if (!parsed.ok) return parsed;
    const { id, title, updatedAt } = parsed.data;

    const path = pathOf(id, updatedAt);
    // NOTE: キャッシュを読めなくても、生成して返す
    const cached = await this.cache.find(path).catch(() => undefined);
    if (cached) return ok(cached);

    // NOTE: 生成に失敗したら例外のまま返す (Controller で INTERNAL_ERROR にする)。失敗した画像はキャッシュしない
    const image = await this.renderer.render({ title, label });
    await this.cache.save(path, image).catch((e) => {
      console.warn(
        "OGP 画像をキャッシュに保存できませんでした",
        path,
        e instanceof Error ? e.message : e,
      );
    });
    return ok(image);
  }
}
