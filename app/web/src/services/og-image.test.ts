import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";

// NOTE: 画像の生成 (wasm・Google Fonts) は行わず、呼ばれた回数とタイトルだけを確かめる
//       mock.module はテストのプロセス全体に効くため、ほかの export は元の実装のまま残す (lib/og-image.test.ts のため)
const actual = await import("../lib/og-image");
const renderOgImage = mock(async (title: string) => new TextEncoder().encode(`png:${title}`));
mock.module("../lib/og-image", () => ({ ...actual, renderOgImage }));

const { blogOgImagePath, getBlogOgImage } = await import("./og-image");
type ServiceContext = Parameters<typeof getBlogOgImage>[0];

const ctx = {} as ServiceContext;
const id = "019b2c3d-4e5f-7a1b-8c2d-3e4f5a6b7c8d";
const updatedAt = new Date("2026-12-17T10:00:00Z");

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

describe("blogOgImagePath", () => {
  test("記事 ID と編集日 (エポックミリ秒) から URL を組み立てる", () => {
    expect(blogOgImagePath(id, updatedAt)).toBe(`/blog/${id}/og.png?v=${updatedAt.getTime()}`);
  });
});

describe("getBlogOgImage", () => {
  let cache: ReturnType<typeof createCache>;

  beforeEach(() => {
    renderOgImage.mockClear();
    cache = createCache();
    (globalThis as { caches?: unknown }).caches = { default: cache };
  });

  afterEach(() => {
    delete (globalThis as { caches?: unknown }).caches;
  });

  test("キャッシュがなければ生成して保存し、2 回目はキャッシュから返す", async () => {
    const first = await getBlogOgImage(ctx, { id, title: "タイトル", updatedAt });
    const second = await getBlogOgImage(ctx, { id, title: "タイトル", updatedAt });

    expect(first.ok && new TextDecoder().decode(first.data)).toBe("png:タイトル");
    expect(second.ok && new TextDecoder().decode(second.data)).toBe("png:タイトル");
    expect(renderOgImage).toHaveBeenCalledTimes(1);
    expect([...cache.store.keys()]).toEqual([
      `https://og-image.cache/blog/${id}/og.png?v=${updatedAt.getTime()}`,
    ]);
  });

  test("編集日が変わると生成し直す", async () => {
    await getBlogOgImage(ctx, { id, title: "古いタイトル", updatedAt });
    const result = await getBlogOgImage(ctx, {
      id,
      title: "新しいタイトル",
      updatedAt: new Date(updatedAt.getTime() + 1000),
    });

    expect(result.ok && new TextDecoder().decode(result.data)).toBe("png:新しいタイトル");
    expect(renderOgImage).toHaveBeenCalledTimes(2);
  });

  test("Cache API がない環境 (Vite の dev サーバー) でも生成して返す", async () => {
    delete (globalThis as { caches?: unknown }).caches;
    const result = await getBlogOgImage(ctx, { id, title: "タイトル", updatedAt });

    expect(result.ok).toBe(true);
    expect(renderOgImage).toHaveBeenCalledTimes(1);
  });

  test("空のタイトル・UUID v7 でない ID は VALIDATION_ERROR", async () => {
    const emptyTitle = await getBlogOgImage(ctx, { id, title: "  ", updatedAt });
    const invalidId = await getBlogOgImage(ctx, { id: "not-an-id", title: "タイトル", updatedAt });

    expect(!emptyTitle.ok && emptyTitle.error.code).toBe("VALIDATION_ERROR");
    expect(!invalidId.ok && invalidId.error.code).toBe("VALIDATION_ERROR");
    expect(renderOgImage).not.toHaveBeenCalled();
  });

  test("生成に失敗したら INTERNAL_ERROR を返し、キャッシュしない", async () => {
    renderOgImage.mockImplementationOnce(async () => {
      throw new Error("フォントを取得できませんでした");
    });
    const result = await getBlogOgImage(ctx, { id, title: "タイトル", updatedAt });

    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
    expect(cache.store.size).toBe(0);
  });
});
