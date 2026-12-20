import "reflect-metadata";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { OgImageCache } from "./ogImageCache";

/** caches.default の代わり (URL をキーにした Map) */
const createCache = () => {
  const store = new Map<string, Response>();
  return {
    store,
    match: async (request: Request) => store.get(request.url)?.clone(),
    put: async (request: Request, response: Response) => {
      store.set(request.url, response);
    },
  };
};

const path = "/blog/019b2c3d-4e5f-7a1b-8c2d-3e4f5a6b7c8d/og.png?v=1";

describe("OgImageCache", () => {
  let cache: ReturnType<typeof createCache>;

  beforeEach(() => {
    cache = createCache();
    (globalThis as { caches?: unknown }).caches = { default: cache };
  });

  afterEach(() => {
    delete (globalThis as { caches?: unknown }).caches;
  });

  test("保存した画像をパスで取得できる", async () => {
    const storage = new OgImageCache();
    await storage.save(path, new Uint8Array([1, 2, 3]));

    expect([...((await storage.find(path)) ?? [])]).toEqual([1, 2, 3]);
    expect([...cache.store.keys()]).toEqual([`https://og-image.cache${path}`]);
    expect(cache.store.get(`https://og-image.cache${path}`)?.headers.get("content-type")).toBe(
      "image/png",
    );
  });

  test("保存していなければ undefined", async () => {
    expect(await new OgImageCache().find(path)).toBeUndefined();
  });

  test("Cache API がない環境では保存せず、undefined を返す", async () => {
    delete (globalThis as { caches?: unknown }).caches;
    const storage = new OgImageCache();
    await storage.save(path, new Uint8Array([1]));
    expect(await storage.find(path)).toBeUndefined();
  });
});
