import { idSchema, ok, parseInput, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { z } from "zod";
import { TOKENS } from "../../di/tokens";
import { blogOgImagePath } from "../../domain/ogImage/ogImage";
import type { IOgImageCache } from "../../domain/ogImage/ogImageCache";
import type { IOgImageRenderer } from "../../domain/ogImage/ogImageRenderer";

// ---- Input / Output (Controller から参照する) ----

const blogOgImageInputSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1),
  updatedAt: z.date(),
});

/** ブログ記事の OGP 画像の入力 (記事 ID・タイトル・編集日) */
export type BlogOgImageInput = z.input<typeof blogOgImageInputSchema>;

/** OGP 画像 (1200×630 の PNG) */
export type OgImageOutput = Uint8Array<ArrayBuffer>;

export interface IOgImageInteractor {
  /**
   * ブログ記事の OGP 画像を返す
   *
   * キャッシュにあればそれを返し、なければタイトルから生成して保存する。キーは記事 ID と編集日 (blogOgImagePath)
   * NOTE: 公開中の記事かどうかの確認と、記事 ID からタイトルを引く処理は呼び出し側 (/blog/:id/og.png のルート) で行う
   */
  getBlogOgImage(input: BlogOgImageInput): Promise<Result<OgImageOutput>>;
}

@injectable()
export class OgImageInteractor implements IOgImageInteractor {
  constructor(
    @inject(TOKENS.OG_IMAGE_RENDERER) private readonly renderer: IOgImageRenderer,
    @inject(TOKENS.OG_IMAGE_CACHE) private readonly cache: IOgImageCache,
  ) {}

  async getBlogOgImage(input: BlogOgImageInput): Promise<Result<OgImageOutput>> {
    const parsed = parseInput(blogOgImageInputSchema, input);
    if (!parsed.ok) return parsed;
    const { id, title, updatedAt } = parsed.data;

    const path = blogOgImagePath(id, updatedAt);
    // NOTE: キャッシュを読めなくても、生成して返す
    const cached = await this.cache.find(path).catch(() => undefined);
    if (cached) return ok(cached);

    // NOTE: 生成に失敗したら例外のまま返す (Controller で INTERNAL_ERROR にする)。失敗した画像はキャッシュしない
    const image = await this.renderer.render(title);
    await this.cache.save(path, image).catch((e) => {
      console.warn(
        "OGP 画像をキャッシュに保存できませんでした",
        id,
        e instanceof Error ? e.message : e,
      );
    });
    return ok(image);
  }
}
