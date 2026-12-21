import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import { ProfileOrg } from "../../domain/profileOrg/profileOrg";
import type { IProfileOrgRepository } from "../../domain/profileOrg/profileOrgRepository";
import { ProfileOrgInteractor } from ".";

// NOTE: Infra (web の AdminService を呼ぶ repository) はメモリ上のモックにする
const AT = new Date("2026-12-01T00:00:00.000Z");

const setup = (overrides: Partial<IProfileOrgRepository> = {}) => {
  const saved: string[] = [];
  const repository: IProfileOrgRepository = {
    find: async () => ok(new ProfileOrg({ currentOrg: "大学院 M2", updatedAt: AT })),
    save: async (profileOrg) => {
      saved.push(profileOrg.currentOrg);
      return ok(new ProfileOrg({ currentOrg: profileOrg.currentOrg, updatedAt: AT }));
    },
    ...overrides,
  };
  return { interactor: new ProfileOrgInteractor(repository), saved };
};

describe("ProfileOrgInteractor", () => {
  test("所属はプレーンなオブジェクトで返す (日時は ISO 8601)", async () => {
    const { interactor } = setup();
    expect(await interactor.get()).toEqual(
      ok({ currentOrg: "大学院 M2", updatedAt: "2026-12-01T00:00:00.000Z" }),
    );
  });

  test("未登録の日時は null", async () => {
    const { interactor } = setup({
      find: async () => ok(new ProfileOrg({ currentOrg: "", updatedAt: null })),
    });
    expect(await interactor.get()).toEqual(ok({ currentOrg: "", updatedAt: null }));
  });

  test("前後の空白を除いて保存する。空も保存できる", async () => {
    const { interactor, saved } = setup();
    await interactor.update({ currentOrg: " 大学院 M1 " });
    await interactor.update({ currentOrg: "" });
    expect(saved).toEqual(["大学院 M1", ""]);
  });

  test("入力の誤りは保存先を呼ばずに返し、保存先のエラーはそのまま返す", async () => {
    const { interactor, saved } = setup();
    const invalid = await interactor.update({ currentOrg: "a".repeat(101) });
    expect(!invalid.ok && invalid.error.fieldErrors?.currentOrg).toBeDefined();
    expect(saved).toEqual([]);

    const failure: Result<never> = err(appError("INTERNAL_ERROR", "down"));
    const broken = setup({ save: async () => failure, find: async () => failure });
    expect(await broken.interactor.update({ currentOrg: "x" })).toEqual(failure);
    expect(await broken.interactor.get()).toEqual(failure);
  });
});
