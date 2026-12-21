import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import { ProfileOrg } from "../../../domain/profileOrg/profileOrg";
import type { AdminServiceStub } from "../adminService";
import { ProfileOrgRepository } from "./profileOrgRepository";

// NOTE: AdminService (Service Binding) はスタブにし、Domain への変換と RPC の失敗の扱いを確かめる
const AT = "2026-12-01T00:00:00.000Z";

const setup = (web: Partial<Record<string, (...args: unknown[]) => unknown>>) =>
  new ProfileOrgRepository(web as unknown as AdminServiceStub);

describe("ProfileOrgRepository", () => {
  test("取得・保存は Domain に変換し、保存は所属だけを送る", async () => {
    const calls: unknown[][] = [];
    const repository = setup({
      getProfileOrg: async () => ok({ currentOrg: "A", updatedAt: new Date(AT) }),
      updateProfileOrg: async (...args) => {
        calls.push(args);
        return ok({ currentOrg: "B", updatedAt: AT });
      },
    });
    const found = await repository.find();
    expect(found.ok && found.data.updatedAt).toEqual(new Date(AT));
    const saved = await repository.save(new ProfileOrg({ currentOrg: "B", updatedAt: null }));
    expect(saved.ok && saved.data.currentOrg).toBe("B");
    expect(saved.ok && saved.data.updatedAt).toEqual(new Date(AT));
    expect(calls).toEqual([[{ currentOrg: "B" }]]);
  });

  test("未登録の日時は null のまま", async () => {
    const repository = setup({
      getProfileOrg: async () => ok({ currentOrg: "", updatedAt: null }),
    });
    const found = await repository.find();
    expect(found.ok && found.data.updatedAt).toBeNull();
  });

  test("RPC の例外は INTERNAL_ERROR にする", async () => {
    const repository = setup({
      getProfileOrg: async () => {
        throw new Error("down");
      },
    });
    const original = console.error;
    console.error = () => {};
    try {
      const found = await repository.find();
      expect(!found.ok && found.error.code).toBe("INTERNAL_ERROR");
    } finally {
      console.error = original;
    }
  });
});
