import { describe, expect, test } from "bun:test";
import { Blog, newBlog } from "./blog";

const PUBLISHED_AT = new Date("2026-01-01T00:00:00Z");

const blog = (overrides: Partial<ConstructorParameters<typeof Blog>[0]> = {}) =>
  new Blog({
    id: "0193b2c4-0000-7000-8000-000000000001",
    title: "タイトル",
    body: "本文",
    summary: "要約",
    status: "draft",
    publishedAt: null,
    views: 0,
    tags: [{ id: "0193b2c4-0000-7000-8000-0000000000a1", name: "TypeScript" }],
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...overrides,
  });

describe("Blog", () => {
  test("本文が変わったら要約を捨て、本文が同じならほかの項目を変えても残す", () => {
    const edited = blog();
    edited.content = { ...edited.content, title: "変更後", status: "published" };
    expect(edited.summary).toBe("要約");
    edited.content = { ...edited.content, body: "変更後の本文" };
    expect(edited.summary).toBeNull();
  });

  test("フィールドは外から直接参照できず、アクセサ経由で読み書きする", () => {
    const entity = blog();
    expect(Object.keys(entity)).toEqual([]);
    entity.title = "新しいタイトル";
    expect(entity.title).toBe("新しいタイトル");
    expect(entity.tagIds).toEqual(["0193b2c4-0000-7000-8000-0000000000a1"]);
  });

  test("id / views / publishedAt / createdAt / updatedAt は直接変更できない", () => {
    const entity = blog();
    for (const key of ["id", "views", "publishedAt", "createdAt", "updatedAt"]) {
      expect(() => {
        (entity as unknown as Record<string, unknown>)[key] = 1;
      }).toThrow();
    }
  });

  test("初めて公開したときに投稿日を設定し、下書きに戻して公開し直しても変えない", () => {
    const entity = blog();
    entity.status = "published";
    expect(entity.publishedAt).toBeInstanceOf(Date);

    const published = blog({ status: "published", publishedAt: PUBLISHED_AT });
    published.status = "draft";
    published.status = "published";
    expect(published.publishedAt).toEqual(PUBLISHED_AT);
  });

  test("content の代入でタイトル・本文・状態・タグを置き換える (保存済みのタグは変えない)", () => {
    const entity = blog();
    entity.content = { title: "T", body: "B", status: "published", tagIds: [] };
    expect(entity.content).toEqual({ title: "T", body: "B", status: "published", tagIds: [] });
    expect(entity.tags).toHaveLength(1);
    expect(entity.publishedAt).not.toBeNull();
  });
});

describe("newBlog", () => {
  test("公開状態で作るなら作成日時を投稿日にし、下書きなら null にする", () => {
    const content = { title: "T", body: "B", tagIds: [] };
    expect(newBlog({ ...content, status: "published" }, PUBLISHED_AT).publishedAt).toEqual(
      PUBLISHED_AT,
    );
    expect(newBlog({ ...content, status: "draft" }, PUBLISHED_AT).publishedAt).toBeNull();
  });
});
