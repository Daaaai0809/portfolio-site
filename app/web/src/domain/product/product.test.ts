import { describe, expect, test } from "bun:test";
import { newProduct, Product } from "./product";

const PUBLISHED_AT = new Date("2026-01-01T00:00:00Z");
const TECHNOLOGY_ID = "0193b2c4-0000-7000-8000-0000000000a1";

const product = (overrides: Partial<ConstructorParameters<typeof Product>[0]> = {}) =>
  new Product({
    id: "0193b2c4-0000-7000-8000-000000000001",
    title: "タイトル",
    summary: "概要",
    thumbnails: [],
    status: "draft",
    publishedAt: null,
    views: 0,
    technologies: [{ id: TECHNOLOGY_ID, name: "TypeScript", iconKey: null }],
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...overrides,
  });

describe("Product", () => {
  test("フィールドは外から直接参照できず、アクセサ経由で読み書きする", () => {
    const entity = product();
    expect(Object.keys(entity)).toEqual([]);
    entity.title = "新しいタイトル";
    expect(entity.title).toBe("新しいタイトル");
    expect(entity.technologyIds).toEqual([TECHNOLOGY_ID]);
  });

  test("id / views / publishedAt / technologies / createdAt / updatedAt は直接変更できない", () => {
    const entity = product();
    for (const key of ["id", "views", "publishedAt", "technologies", "createdAt", "updatedAt"]) {
      expect(() => {
        (entity as unknown as Record<string, unknown>)[key] = 1;
      }).toThrow();
    }
  });

  test("初めて公開したときに投稿日を設定し、下書きに戻して公開し直しても変えない", () => {
    const entity = product();
    entity.status = "published";
    expect(entity.publishedAt).toBeInstanceOf(Date);

    const published = product({ status: "published", publishedAt: PUBLISHED_AT });
    published.status = "draft";
    published.status = "published";
    expect(published.publishedAt).toEqual(PUBLISHED_AT);
  });

  test("content の代入ですべての項目を置き換える (保存済みの使用技術は変えない)", () => {
    const entity = product();
    const content = {
      title: "T",
      summary: "S",
      thumbnails: [{ id: "t1", key: "product/thumbnail/a/b.png" }],
      status: "published" as const,
      technologyIds: [],
    };
    entity.content = content;
    expect(entity.content).toEqual(content);
    expect(entity.technologies).toHaveLength(1);
    expect(entity.publishedAt).not.toBeNull();
  });
});

describe("newProduct", () => {
  test("公開状態で作るなら作成日時を投稿日にし、下書きなら null にする", () => {
    const content = { title: "T", summary: "S", thumbnails: [], technologyIds: [] };
    expect(newProduct({ ...content, status: "published" }, PUBLISHED_AT).publishedAt).toEqual(
      PUBLISHED_AT,
    );
    expect(newProduct({ ...content, status: "draft" }, PUBLISHED_AT).publishedAt).toBeNull();
  });
});
