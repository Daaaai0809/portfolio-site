import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import { Technology } from "../../../domain/technology/technology";
import type { AdminServiceStub } from "../adminService";
import { TechnologyRepository } from "./technologyRepository";

// NOTE: AdminService (Service Binding) はスタブにし、Domain への変換と RPC の失敗の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";
const AT = new Date("2026-12-01T00:00:00.000Z");
const record = {
  id: ID,
  name: "TypeScript",
  iconKey: "technologies/a.png",
  iconUrl: "https://example.com/assets/technologies/a.png",
  createdAt: AT,
  updatedAt: AT,
};

const setup = (web: Partial<Record<string, (...args: unknown[]) => unknown>>) =>
  new TechnologyRepository(web as unknown as AdminServiceStub);

describe("TechnologyRepository", () => {
  test("一覧・詳細は Product の件数を含めて Domain に変換する", async () => {
    const repository = setup({
      listTechnologies: async () => ok([{ ...record, productCount: 3 }]),
      getTechnology: async () => ok({ ...record, productCount: 5 }),
    });
    const all = await repository.findAll();
    expect(all.ok && all.data[0]?.productCount).toBe(3);
    expect(all.ok && all.data[0]?.iconUrl).toBe(record.iconUrl);
    expect(all.ok && all.data[0]?.createdAt).toEqual(AT);
    const one = await repository.findById(ID);
    expect(one.ok && one.data.productCount).toBe(5);
  });

  test("作成した使用技術の Product の件数は 0、編集は保存前の件数を引き継ぐ", async () => {
    const calls: unknown[][] = [];
    const repository = setup({
      createTechnology: async (...args) => {
        calls.push(args);
        return ok(record);
      },
      updateTechnology: async (...args) => {
        calls.push(args);
        return ok({ ...record, name: "TS", iconKey: null });
      },
    });
    const created = await repository.create({ name: "TypeScript", iconKey: "technologies/a.png" });
    expect(created.ok && created.data.productCount).toBe(0);

    const technology = new Technology({
      ...record,
      name: "TS",
      iconKey: null,
      productCount: 4,
    });
    const updated = await repository.update(technology);
    expect(updated.ok && updated.data.productCount).toBe(4);
    expect(updated.ok && updated.data.name).toBe("TS");
    expect(calls).toEqual([
      [{ name: "TypeScript", iconKey: "technologies/a.png" }],
      [ID, { name: "TS", iconKey: null }],
    ]);
  });

  test("AdminService のエラーはそのまま返し、RPC の例外は INTERNAL_ERROR にする", async () => {
    const conflict = err(appError("CONFLICT", "重複", { name: ["重複"] }));
    const repository = setup({
      createTechnology: async () => conflict,
      deleteTechnology: async () => {
        throw new Error("down");
      },
    });
    expect(await repository.create({ name: "x", iconKey: null })).toEqual(conflict);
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
