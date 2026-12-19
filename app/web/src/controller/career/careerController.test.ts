import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { ICareerInteractor } from "../../usecase/career/careerInteractor";
import type { Audience } from "../baseController";
import { CareerController } from "./careerController";

// NOTE: Usecase はモックにし、呼び出し元ごとに呼べるメソッドだけを確かめる
const setup = (audience: Audience) => {
  const calls: string[] = [];
  const record =
    <T>(name: string, value: T) =>
    async () => {
      calls.push(name);
      return ok(value);
    };
  const interactor: ICareerInteractor = {
    list: record("list", []),
    get: record("get", {} as never),
    create: record("create", {} as never),
    update: record("update", {} as never),
    delete: record("delete", null),
    reorder: record("reorder", []),
  };
  return { controller: new CareerController(interactor, audience), calls };
};

const ID = "0193b2c4-0000-7000-8000-000000000001";
const INPUT = { organization: "組織", startDate: "2020-04-01" };

describe("CareerController", () => {
  test("public は一覧だけを呼べる。それ以外は Usecase を呼ばずに FORBIDDEN", async () => {
    const { controller, calls } = setup("public");
    expect(await controller.list()).toEqual(ok([]));

    const forbidden = [
      controller.get(ID),
      controller.create(INPUT),
      controller.update(ID, INPUT),
      controller.delete(ID),
      controller.reorder([ID]),
    ];
    for (const result of await Promise.all(forbidden)) {
      expect(result).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    }
    expect(calls).toEqual(["list"]);
  });

  test("admin はすべて呼べる", async () => {
    const { controller, calls } = setup("admin");
    await controller.list();
    await controller.get(ID);
    await controller.create(INPUT);
    await controller.update(ID, INPUT);
    await controller.delete(ID);
    await controller.reorder([ID]);
    expect(calls).toEqual(["list", "get", "create", "update", "delete", "reorder"]);
  });

  test("Usecase の想定外の例外は INTERNAL_ERROR にする", async () => {
    const { controller } = setup("admin");
    const failing = new CareerController(
      {
        ...(controller as unknown as { interactor: ICareerInteractor }).interactor,
        list: async () => {
          throw new Error("boom");
        },
      },
      "admin",
    );
    expect(await failing.list()).toMatchObject({ ok: false, error: { code: "INTERNAL_ERROR" } });
  });
});
