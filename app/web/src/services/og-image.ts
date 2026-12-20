import { idSchema, ok, type Result } from "@portfolio/schema";
import { z } from "zod";
import { renderOgImage } from "../lib/og-image";
import type { ServiceContext } from "./context";
import { withInput } from "./result";

// NOTE: ブログの OGP 画像は表示時に生成して Cache API (caches.default) に保存する (#63 で決定)。R2 には保存しない
// URL に編集日 (?v=<updated_at>) を付けるため、タイトルを変えると別の URL (別のキャッシュ) になる
const CACHE_TTL_SECONDS = 30 * 24 * 60 * 60;

/** ブラウザ・CDN 向けの Cache-Control。URL に編集日を含むため、同じ URL の画像は変わらない */
export const OG_IMAGE_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** 編集日を URL の v に入れる値 (エポックミリ秒) にする */
const versionOf = (updatedAt: Date): string => String(updatedAt.getTime());

/**
 * ブログ記事の OGP 画像のパス (`/blog/:id/og.png?v=<updated_at>`)
 *
 * サービス層の戻り値やカルーセル (#64) から使う。v は編集日 (エポックミリ秒)
 */
export const blogOgImagePath = (id: string, updatedAt: Date): string =>
  `/blog/${encodeURIComponent(id)}/og.png?v=${versionOf(updatedAt)}`;

const blogOgImageInputSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1),
  updatedAt: z.date(),
});
export type BlogOgImageInput = z.input<typeof blogOgImageInputSchema>;

const cacheKey = (id: string, updatedAt: Date) =>
  new Request(`https://og-image.cache${blogOgImagePath(id, updatedAt)}`);

/** Cache API (Workers の caches.default)。Workers 以外 (bun test など) にはないため、そのときはキャッシュしない */
const cacheStorage = (): Cache | undefined =>
  typeof caches !== "undefined" && "default" in caches
    ? (caches as unknown as { default: Cache }).default
    : undefined;

const readCache = async (key: Request): Promise<Uint8Array<ArrayBuffer> | undefined> => {
  const response = await cacheStorage()?.match(key);
  return response ? new Uint8Array(await response.arrayBuffer()) : undefined;
};

const writeCache = async (key: Request, image: Uint8Array<ArrayBuffer>) => {
  await cacheStorage()?.put(
    key,
    new Response(image, {
      headers: { "content-type": "image/png", "cache-control": `max-age=${CACHE_TTL_SECONDS}` },
    }),
  );
};

/**
 * ブログ記事の OGP 画像 (1200×630 の PNG) を返す
 *
 * キャッシュ (Cache API) にあればそれを返し、なければタイトルから生成して保存する。キーは記事 ID と編集日
 * NOTE: 公開中の記事かどうかの確認と、記事 ID からタイトルを引く処理は呼び出し側 (/blog/:id/og.png のルート) で行う
 */
export const getBlogOgImage = (
  _ctx: ServiceContext,
  input: BlogOgImageInput,
): Promise<Result<Uint8Array<ArrayBuffer>>> =>
  withInput(blogOgImageInputSchema, input, async ({ id, title, updatedAt }) => {
    const key = cacheKey(id, updatedAt);
    const cached = await readCache(key).catch(() => undefined);
    if (cached) return ok(cached);
    const image = await renderOgImage(title);
    await writeCache(key, image).catch((e) => {
      console.warn(
        "OGP 画像をキャッシュに保存できませんでした",
        id,
        e instanceof Error ? e.message : e,
      );
    });
    return ok(image);
  });
