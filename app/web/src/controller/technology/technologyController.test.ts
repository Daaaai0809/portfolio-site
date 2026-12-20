import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { ITechnologyInteractor, TechnologyListInput } from "../../usecase/technology";
import type { Audience } from "../baseController";
import { TechnologyController } from "./technologyController";

// NOTE: Usecase はモックにし、呼び出し元ごとに呼べるメソッドとProduct の件数の数え方を確かめる
const setup = (audience: Audience) => {
  const calls: string[] = [];
  const listInputs: TechnologyListInput[] = [];
  const record =
    <T>(name: string, value: T) =>
    async () => {
      calls.push(name);
      return ok(value);
    };
  const interactor: ITechnologyInteractor = {
    list: async (input) => {
      calls.push("list");
      listInputs.push(input);
      return ok([]);
    },
    get: record("get", {} as never),
    create: record("create", {} as never),
    update: record("update", {} as never),
    delete: record("delete", null),
  };
  return { controller: new TechnologyController(interactor, audience), calls, listInputs };
};

const ID = "0193b2c4-0000-7000-8000-000000000001";
const INPUT = { name: "TypeScript" };

describe("TechnologyController", () => {
  test("public は一覧だけを呼べ、公開済みの Productだけを数える。それ以外は FORBIDDEN", async () => {
    const { controller, calls, listInputs } = setup("public");
    expect(await controller.list()).toEqual(ok([]));
    expect(listInputs).toEqual([{ includeDrafts: false }]);

    const forbidden = [
      controller.get(ID),
      controller.create(INPUT),
      controller.update(ID, INPUT),
      controller.delete(ID),
    ];
    for (const result of await Promise.all(forbidden)) {
      expect(result).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    }
    expect(calls).toEqual(["list"]);
  });

  test("admin はすべて呼べ、一覧は下書きを含めて数える", async () => {
    const { controller, calls, listInputs } = setup("admin");
    await controller.list();
    await controller.get(ID);
    await controller.create(INPUT);
    await controller.update(ID, INPUT);
    await controller.delete(ID);
    expect(calls).toEqual(["list", "get", "create", "update", "delete"]);
    expect(listInputs).toEqual([{ includeDrafts: true }]);
  });
});
