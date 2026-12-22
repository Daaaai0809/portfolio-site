import { injectable } from "inversify";
import type { IOgImageCache } from "../../../domain/ogImage/ogImageCache";

// NOTE: ブログ・Product の OGP 画像は表示時に生成して Cache API (caches.default) に保存する (#63 で決定)。R2 には保存しない
const CACHE_TTL_SECONDS = 30 * 24 * 60 * 60;

const cacheKey = (path: string) => new Request(`https://og-image.cache${path}`);

/** Cache API (Workers の caches.default)。Workers 以外 (bun test・Vite の dev サーバー) にはないため、そのときはキャッシュしない */
const cacheStorage = (): Cache | undefined =>
  typeof caches !== "undefined" && "default" in caches
    ? (caches as unknown as { default: Cache }).default
    : undefined;

/** Cache API に保存した OGP 画像 */
@injectable()
export class OgImageCache implements IOgImageCache {
  async find(path: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
    const response = await cacheStorage()?.match(cacheKey(path));
    return response ? new Uint8Array(await response.arrayBuffer()) : undefined;
  }

  async save(path: string, image: Uint8Array<ArrayBuffer>): Promise<void> {
    await cacheStorage()?.put(
      cacheKey(path),
      new Response(image, {
        headers: { "content-type": "image/png", "cache-control": `max-age=${CACHE_TTL_SECONDS}` },
      }),
    );
  }
}
