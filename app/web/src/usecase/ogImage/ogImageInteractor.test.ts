import "reflect-metadata";
import { describe, expect, mock, test } from "bun:test";
import { blogOgImagePath, productOgImagePath } from "../../domain/ogImage/ogImage";
import type { IOgImageCache } from "../../domain/ogImage/ogImageCache";
import type { IOgImageRenderer, OgImageContent } from "../../domain/ogImage/ogImageRenderer";
import { OgImageInteractor } from ".";

// NOTE: 画像の生成 (wasm・Google Fonts) とキャッシュはモックにし、呼ばれた回数とタイトルだけを確かめる

const id = "019b2c3d-4e5f-7a1b-8c2d-3e4f5a6b7c8d";
const updatedAt = new Date("2026-12-17T10:00:00Z");

/** メモリ上のキャッシュ */
class InMemoryOgImageCache implements IOgImageCache {
  store = new Map<string, Uint8Array<ArrayBuffer>>();
  async find(path: string) {
    return this.store.get(path);
  }
  async save(path: string, image: Uint8Array<ArrayBuffer>) {
    this.store.set(path, image);
  }
}

const setup = () => {
  const render = mock(async ({ title, label }: OgImageContent) =>
    new TextEncoder().encode(`png:${title}:${label}`),
  );
  const renderer: IOgImageRenderer = { render };
  const cache = new InMemoryOgImageCache();
  return { interactor: new OgImageInteractor(renderer, cache), render, cache };
};

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe("blogOgImagePath", () => {
  test("記事 ID と編集日 (エポックミリ秒) から URL を組み立てる", () => {
    expect(blogOgImagePath(id, updatedAt)).toBe(`/blog/${id}/og.png?v=${updatedAt.getTime()}`);
  });
});

describe("OgImageInteractor.getBlogOgImage", () => {
  test("キャッシュがなければ生成して保存し、2 回目はキャッシュから返す", async () => {
    const { interactor, render, cache } = setup();
    const first = await interactor.getBlogOgImage({ id, title: "タイトル", updatedAt });
    const second = await interactor.getBlogOgImage({ id, title: "タイトル", updatedAt });

    expect(first.ok && decode(first.data)).toBe("png:タイトル:Blog");
    expect(second.ok && decode(second.data)).toBe("png:タイトル:Blog");
    expect(render).toHaveBeenCalledTimes(1);
    expect([...cache.store.keys()]).toEqual([blogOgImagePath(id, updatedAt)]);
  });

  test("編集日が変わると生成し直す", async () => {
    const { interactor, render } = setup();
    await interactor.getBlogOgImage({ id, title: "古いタイトル", updatedAt });
    const result = await interactor.getBlogOgImage({
      id,
      title: "新しいタイトル",
      updatedAt: new Date(updatedAt.getTime() + 1000),
    });

    expect(result.ok && decode(result.data)).toBe("png:新しいタイトル:Blog");
    expect(render).toHaveBeenCalledTimes(2);
  });

  test("キャッシュの読み書きに失敗しても生成して返す", async () => {
    const { interactor, render, cache } = setup();
    cache.find = async () => {
      throw new Error("読めません");
    };
    cache.save = async () => {
      throw new Error("書けません");
    };
    const result = await interactor.getBlogOgImage({ id, title: "タイトル", updatedAt });

    expect(result.ok).toBe(true);
    expect(render).toHaveBeenCalledTimes(1);
  });

  test("空のタイトル・UUID v7 でない ID は VALIDATION_ERROR", async () => {
    const { interactor, render } = setup();
    const emptyTitle = await interactor.getBlogOgImage({ id, title: "  ", updatedAt });
    const invalidId = await interactor.getBlogOgImage({
      id: "not-an-id",
      title: "タイトル",
      updatedAt,
    });

    expect(!emptyTitle.ok && emptyTitle.error.code).toBe("VALIDATION_ERROR");
    expect(!invalidId.ok && invalidId.error.code).toBe("VALIDATION_ERROR");
    expect(render).not.toHaveBeenCalled();
  });

  test("生成に失敗したら例外を投げ、キャッシュしない", async () => {
    const { interactor, render, cache } = setup();
    render.mockImplementationOnce(async () => {
      throw new Error("フォントを取得できませんでした");
    });

    await expect(interactor.getBlogOgImage({ id, title: "タイトル", updatedAt })).rejects.toThrow();
    expect(cache.store.size).toBe(0);
  });
});

describe("OgImageInteractor.getProductOgImage", () => {
  test("右下を Product にして生成し、Product のパスで保存する", async () => {
    const { interactor, render, cache } = setup();
    const input = { id, title: "タイトル", updatedAt };
    const first = await interactor.getProductOgImage(input);
    await interactor.getProductOgImage(input);

    expect(first.ok && decode(first.data)).toBe("png:タイトル:Product");
    expect(render).toHaveBeenCalledTimes(1);
    expect(productOgImagePath(id, updatedAt)).toBe(
      `/products/${id}/og.png?v=${updatedAt.getTime()}`,
    );
    expect([...cache.store.keys()]).toEqual([productOgImagePath(id, updatedAt)]);
  });
});
