import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import { Blog } from "../../../domain/blog/blog";
import type { AdminServiceStub } from "../adminService";
import { BlogRepository } from "./blogRepository";

// NOTE: AdminService (Service Binding) はスタブにし、Domain への変換と渡す値を確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";
const TAG = { id: "0193b2c4-0000-7000-8000-0000000000a1", name: "A" };
const AT = new Date("2026-12-01T00:00:00.000Z");

const record = {
  id: ID,
  title: "タイトル",
  summary: "要約",
  status: "draft" as const,
  publishedAt: null,
  views: 0,
  tags: [TAG],
  createdAt: AT,
  updatedAt: AT,
  ogImagePath: `/blog/${ID}/og.png`,
  body: "本文",
};

const setup = (web: Partial<Record<string, (...args: unknown[]) => unknown>>) =>
  new BlogRepository(web as unknown as AdminServiceStub);

describe("BlogRepository", () => {
  test("一覧は本文なしの項目に、詳細は Blog にする (日時は文字列でも受け付ける)", async () => {
    const calls: unknown[] = [];
    const repository = setup({
      listBlogs: async (query) => {
        calls.push(query);
        const { body: _, ...summary } = record;
        return ok({ items: [summary], page: 1, perPage: 20, total: 1, totalPages: 1 });
      },
      getBlog: async () => ok({ ...record, createdAt: AT.toISOString() }),
    });
    const list = await repository.search({ keyword: "a" });
    expect(calls).toEqual([{ keyword: "a" }]);
    expect(list.ok && list.data.items[0]).toEqual({
      id: ID,
      title: "タイトル",
      summary: "要約",
      status: "draft",
      publishedAt: null,
      views: 0,
      tags: [TAG],
      createdAt: AT,
      updatedAt: AT,
    });
    const one = await repository.findById(ID);
    expect(one.ok && one.data.createdAt).toEqual(AT);
    expect(one.ok && one.data.body).toBe("本文");
    expect(one.ok && one.data.summary).toBe("要約");
  });

  test("編集はブログの内容 (タグは ID) を渡す", async () => {
    const calls: unknown[][] = [];
    const repository = setup({
      updateBlog: async (...args) => {
        calls.push(args);
        return ok(record);
      },
    });
    const blog = new Blog({ ...record, tags: [TAG] });
    blog.title = "更新";
    await repository.update(blog);
    expect(calls).toEqual([
      [ID, { title: "更新", body: "本文", status: "draft", tagIds: [TAG.id] }],
    ]);
  });
});
