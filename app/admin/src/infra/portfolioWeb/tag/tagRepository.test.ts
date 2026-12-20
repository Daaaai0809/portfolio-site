import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import { Tag } from "../../../domain/tag/tag";
import type { AdminServiceStub } from "../adminService";
import { TagRepository } from "./tagRepository";

// NOTE: AdminService (Service Binding) はスタブにし、Domain への変換と RPC の失敗の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";
const AT = "2026-12-01T00:00:00.000Z";
const record = { id: ID, name: "TypeScript", createdAt: AT, updatedAt: AT };

const setup = (web: Partial<Record<string, (...args: unknown[]) => unknown>>) =>
  new TagRepository(web as unknown as AdminServiceStub);

describe("TagRepository", () => {
  test("一覧・詳細はブログの件数を含めて Domain に変換する", async () => {
    const repository = setup({
      listTags: async () => ok([{ ...record, blogCount: 3 }]),
      getTag: async () => ok({ ...record, blogCount: 5 }),
    });
    const all = await repository.findAll();
    expect(all.ok && all.data[0]?.blogCount).toBe(3);
    expect(all.ok && all.data[0]?.createdAt).toEqual(new Date(AT));
    const one = await repository.findById(ID);
    expect(one.ok && one.data.blogCount).toBe(5);
  });

  test("作成したタグのブログの件数は 0、編集は保存前の件数を引き継ぐ", async () => {
    const calls: unknown[][] = [];
    const repository = setup({
      createTag: async (...args) => {
        calls.push(args);
        return ok(record);
      },
      updateTag: async (...args) => {
        calls.push(args);
        return ok({ ...record, name: "TS" });
      },
    });
    const created = await repository.create("TypeScript");
    expect(created.ok && created.data.blogCount).toBe(0);

    const tag = new Tag({
      id: ID,
      name: "TS",
      blogCount: 4,
      createdAt: new Date(AT),
      updatedAt: new Date(AT),
    });
    const updated = await repository.update(tag);
    expect(updated.ok && updated.data.blogCount).toBe(4);
    expect(updated.ok && updated.data.name).toBe("TS");
    expect(calls).toEqual([[{ name: "TypeScript" }], [ID, { name: "TS" }]]);
  });

  test("AdminService のエラーはそのまま返し、RPC の例外は INTERNAL_ERROR にする", async () => {
    const conflict = err(appError("CONFLICT", "重複", { name: ["重複"] }));
    const repository = setup({
      createTag: async () => conflict,
      deleteTag: async () => {
        throw new Error("down");
      },
    });
    expect(await repository.create("x")).toEqual(conflict);
    const original = console.error;
    console.error = () => {};
    try {
      const deleted = await repository.delete(ID);
      expect(!deleted.ok && deleted.error.code).toBe("INTERNAL_ERROR");
    } finally {
      console.error = original;
    }
  });
});
