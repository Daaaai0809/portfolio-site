import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IProfileOrgInteractor, ProfileOrgFormInput } from "../../usecase/profileOrg";
import { ProfileOrgController } from "./profileOrgController";

// NOTE: Usecase はモックにし、リクエストから Usecase の入力への変換を確かめる
const OUTPUT = { currentOrg: "大学院 M2", updatedAt: null };

const setup = () => {
  const inputs: ProfileOrgFormInput[] = [];
  const interactor: IProfileOrgInteractor = {
    get: async () => ok(OUTPUT),
    update: async (input) => {
      inputs.push(input);
      return ok(OUTPUT);
    },
  };
  return { controller: new ProfileOrgController(interactor), inputs };
};

describe("ProfileOrgController", () => {
  test("取得はレスポンスの形で返す", async () => {
    const { controller } = setup();
    expect(await controller.get()).toEqual(ok(OUTPUT));
  });

  test("本文の所属を Usecase に渡す。文字列でなければ空にする", async () => {
    const { controller, inputs } = setup();
    await controller.update({ currentOrg: "大学院 M1" });
    await controller.update({ currentOrg: 1 });
    await controller.update(null);
    expect(inputs).toEqual([{ currentOrg: "大学院 M1" }, { currentOrg: "" }, { currentOrg: "" }]);
  });

  test("想定外の例外は INTERNAL_ERROR にする", async () => {
    const controller = new ProfileOrgController({
      get: async () => {
        throw new Error("down");
      },
      update: async () => ok(OUTPUT),
    });
    const original = console.error;
    console.error = () => {};
    try {
      const result = await controller.get();
      expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
    } finally {
      console.error = original;
    }
  });
});
