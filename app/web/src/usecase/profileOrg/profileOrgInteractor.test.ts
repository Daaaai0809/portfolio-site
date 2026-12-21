import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ProfileOrg } from "../../domain/profileOrg/profileOrg";
import type { IProfileOrgRepository } from "../../domain/profileOrg/profileOrgRepository";
import { ProfileOrgInteractor } from "./profileOrgInteractor";

// NOTE: Infra (repository の抽象) はメモリ上のモックにする
const AT = new Date("2026-12-01T00:00:00.000Z");

const setup = (initial?: string) => {
  let current =
    initial === undefined ? undefined : new ProfileOrg({ currentOrg: initial, updatedAt: AT });
  const saved: string[] = [];
  const repository: IProfileOrgRepository = {
    find: async () => current,
    save: async (currentOrg) => {
      saved.push(currentOrg);
      current = new ProfileOrg({ currentOrg, updatedAt: AT });
      return current;
    },
  };
  return { interactor: new ProfileOrgInteractor(repository), saved };
};

describe("ProfileOrgInteractor", () => {
  test("登録済みの所属を返す", async () => {
    const { interactor } = setup("大学院 M2");
    expect(await interactor.get()).toEqual({
      ok: true,
      data: { currentOrg: "大学院 M2", updatedAt: AT },
    });
  });

  test("未登録なら空を返す", async () => {
    const { interactor } = setup();
    expect(await interactor.get()).toEqual({ ok: true, data: { currentOrg: "", updatedAt: null } });
  });

  test("前後の空白を除いて保存する。空も保存できる", async () => {
    const { interactor, saved } = setup();
    const updated = await interactor.update({ currentOrg: "  大学院 M1  " });
    expect(updated.ok && updated.data.currentOrg).toBe("大学院 M1");
    await interactor.update({ currentOrg: "   " });
    expect(saved).toEqual(["大学院 M1", ""]);
  });

  test("長すぎる所属は保存せずに VALIDATION_ERROR を返す", async () => {
    const { interactor, saved } = setup();
    const result = await interactor.update({ currentOrg: "a".repeat(101) });
    expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
    expect(!result.ok && result.error.fieldErrors?.currentOrg).toBeDefined();
    expect(saved).toEqual([]);
  });
});
