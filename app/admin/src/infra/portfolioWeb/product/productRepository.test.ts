import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import { Product } from "../../../domain/product/product";
import type { AdminServiceStub } from "../adminService";
import { ProductRepository } from "./productRepository";

// NOTE: AdminService (Service Binding) はスタブにし、Domain への変換と渡す値を確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TECHNOLOGY = {
  id: "0193b2c4-0000-7000-8000-0000000000a1",
  name: "TypeScript",
  iconUrl: "/images/default-icon.svg",
};
const AT = new Date("2026-12-01T00:00:00.000Z");

const record = {
  id: ID,
  title: "Portfolio",
  thumbnailUrl: "https://assets.example.com/a.png",
  status: "draft" as const,
  publishedAt: null,
  views: 0,
  technologies: [TECHNOLOGY],
  createdAt: AT,
  updatedAt: AT,
  summary: "# 概要",
  thumbnails: [
    { id: "t1", key: "a.png", url: "https://assets.example.com/a.png" },
    { id: "t2", key: "b.png", url: "https://assets.example.com/b.png" },
  ],
};

const setup = (web: Partial<Record<string, (...args: unknown[]) => unknown>>) =>
  new ProductRepository(web as unknown as AdminServiceStub);

describe("ProductRepository", () => {
  test("一覧は概要なしの項目に、詳細は Product にする (日時は文字列でも受け付ける)", async () => {
    const calls: unknown[] = [];
    const repository = setup({
      listProducts: async (query) => {
        calls.push(query);
        const { summary: _, thumbnails: __, ...summary } = record;
        return ok({ items: [summary], page: 1, perPage: 20, total: 1, totalPages: 1 });
      },
      getProduct: async () => ok({ ...record, createdAt: AT.toISOString() }),
    });
    const list = await repository.search({ keyword: "a" });
    expect(calls).toEqual([{ keyword: "a" }]);
    const { summary: _, thumbnails: __, ...summary } = record;
    expect(list.ok && list.data.items[0]).toEqual(summary);
    const one = await repository.findById(ID);
    expect(one.ok && one.data.createdAt).toEqual(AT);
    expect(one.ok && one.data.summary).toBe("# 概要");
    expect(one.ok && one.data.thumbnails).toEqual(record.thumbnails);
    expect(one.ok && one.data.content.thumbnailKeys).toEqual(["a.png", "b.png"]);
  });

  test("編集は Product の内容 (使用技術は ID と新しい技術名) を渡す", async () => {
    const calls: unknown[][] = [];
    const repository = setup({
      updateProduct: async (...args) => {
        calls.push(args);
        return ok(record);
      },
    });
    const product = new Product({ ...record, technologies: [TECHNOLOGY] });
    product.content = {
      ...product.content,
      title: "更新",
      thumbnailKeys: ["b.png"],
      newTechnologyNames: ["Rust"],
    };
    await repository.update(product);
    expect(calls).toEqual([
      [
        ID,
        {
          title: "更新",
          summary: "# 概要",
          thumbnailKeys: ["b.png"],
          status: "draft",
          technologyIds: [TECHNOLOGY.id],
          newTechnologyNames: ["Rust"],
          registeredThumbnailKeys: ["a.png", "b.png"],
        },
      ],
    ]);
  });

  test("作成は ID を付けて渡し、サムネイルの保存・削除は Product の ID を渡す", async () => {
    const calls: unknown[][] = [];
    const repository = setup({
      createProduct: async (...args) => {
        calls.push(["create", ...args]);
        return ok(record);
      },
      uploadProductThumbnail: async (...args) => {
        calls.push(["upload", ...args]);
        return ok({ key: "c.png", url: "https://assets.example.com/c.png" });
      },
      deleteProductThumbnail: async (...args) => {
        calls.push(["delete", ...args]);
        return ok(null);
      },
    });
    const file = { contentType: "image/png", data: new ArrayBuffer(1) };
    expect(await repository.saveThumbnail(ID, file)).toEqual(ok({ key: "c.png" }));
    const { content } = new Product({ ...record, technologies: [TECHNOLOGY] });
    await repository.create(ID, content);
    expect(await repository.deleteThumbnail(ID, "t1")).toEqual(ok(null));
    expect(calls).toEqual([
      ["upload", { productId: ID, ...file }],
      ["create", { id: ID, ...content }],
      ["delete", ID, "t1"],
    ]);
  });
});
