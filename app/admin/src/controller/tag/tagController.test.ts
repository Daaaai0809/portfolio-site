import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { ITagInteractor, TagFormInput } from "../../usecase/tag/tagInteractor";
import { TagController } from "./tagController";

// NOTE: Usecase はモックにし、入力の変換と例外の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";

const setup = (overrides: Partial<ITagInteractor> = {}) => {
  const inputs: TagFormInput[] = [];
  const interactor: ITagInteractor = {
    list: async () => ok([]),
    get: async () => ok({} as never),
    create: async (input) => {
      inputs.push(input);
      return ok({} as never);
    },
    update: async (_id, input) => {
      inputs.push(input);
      return ok({} as never);
    },
    delete: async () => ok(null),
    ...overrides,
  };
  return { controller: new TagController(interactor, "admin"), inputs };
};

describe("TagController", () => {
  test("admin はすべてのメソッドを呼べる", async () => {
    const { controller } = setup();
    expect(await controller.list()).toEqual(ok([]));
    expect((await controller.get(ID)).ok).toBe(true);
    expect((await controller.create({ name: "a" })).ok).toBe(true);
    expect((await controller.update(ID, { name: "a" })).ok).toBe(true);
    expect(await controller.delete(ID)).toEqual(ok(null));
  });

  test("本文のタグ名を Usecase の入力にする (文字列でなければ空)", async () => {
    const { controller, inputs } = setup();
    await controller.create({ name: "React" });
    await controller.create(null);
    await controller.update(ID, { name: 1 });
    expect(inputs).toEqual([{ name: "React" }, { name: "" }, { name: "" }]);
  });

  test("想定外の例外は INTERNAL_ERROR にする", async () => {
    const { controller } = setup({
      list: async () => {
        throw new Error("boom");
      },
    });
    const original = console.error;
    console.error = () => {};
    try {
      const result = await controller.list();
      expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
    } finally {
      console.error = original;
    }
  });
});
