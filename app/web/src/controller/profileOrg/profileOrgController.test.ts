import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IProfileOrgInteractor } from "../../usecase/profileOrg";
import type { Audience } from "../baseController";
import { ProfileOrgController } from "./profileOrgController";

// NOTE: Usecase はモックにし、呼び出し元ごとに呼べるメソッドだけを確かめる
const OUTPUT = { currentOrg: "大学院 M2", updatedAt: null };

const setup = (audience: Audience) => {
  const calls: string[] = [];
  const interactor: IProfileOrgInteractor = {
    get: async () => {
      calls.push("get");
      return ok(OUTPUT);
    },
    update: async () => {
      calls.push("update");
      return ok(OUTPUT);
    },
  };
  return { controller: new ProfileOrgController(interactor, audience), calls };
};

describe("ProfileOrgController", () => {
  test("public は取得だけを呼べる。更新は Usecase を呼ばずに FORBIDDEN", async () => {
    const { controller, calls } = setup("public");
    expect(await controller.get()).toEqual(ok(OUTPUT));
    const updated = await controller.update({ currentOrg: "x" });
    expect(!updated.ok && updated.error.code).toBe("FORBIDDEN");
    expect(calls).toEqual(["get"]);
  });

  test("admin は取得・更新を呼べる", async () => {
    const { controller, calls } = setup("admin");
    expect(await controller.get()).toEqual(ok(OUTPUT));
    expect(await controller.update({ currentOrg: "x" })).toEqual(ok(OUTPUT));
    expect(calls).toEqual(["get", "update"]);
  });
});
