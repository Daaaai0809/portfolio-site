import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import type {
  ITechnologyInteractor,
  TechnologyFormInput,
  TechnologyOutput,
} from "../../usecase/technology";
import { TechnologyController } from "./technologyController";

// NOTE: Usecase はモックにし、入力の変換と例外の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";

const OUTPUT: TechnologyOutput = {
  id: ID,
  name: "TypeScript",
  iconKey: null,
  iconUrl: "/images/default-icon.svg",
  productCount: 2,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const setup = (overrides: Partial<ITechnologyInteractor> = {}) => {
  const inputs: TechnologyFormInput[] = [];
  const interactor: ITechnologyInteractor = {
    list: async () => ok([]),
    get: async () => ok(OUTPUT),
    create: async (input) => {
      inputs.push(input);
      return ok(OUTPUT);
    },
    update: async (_id, input) => {
      inputs.push(input);
      return ok(OUTPUT);
    },
    delete: async () => ok(null),
    ...overrides,
  };
  return { controller: new TechnologyController(interactor), inputs };
};

const formData = (entries: Record<string, string | File>) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) form.append(key, value);
  return form;
};

describe("TechnologyController", () => {
  test("Usecase の出力を API のレスポンスにして返す", async () => {
    const { controller } = setup({ list: async () => ok([OUTPUT]) });
    const response = { ...OUTPUT };
    expect(await controller.list()).toEqual(ok([response]));
    expect(await controller.get(ID)).toEqual(ok(response));
    expect(await controller.create(new FormData())).toEqual(ok(response));
    expect(await controller.update(ID, new FormData())).toEqual(ok(response));
    expect(await controller.delete(ID)).toEqual(ok(null));
  });

  test("フォームを Usecase の入力にする (空のファイルはアイコン未選択、removeIcon は on のときだけ)", async () => {
    const { controller, inputs } = setup();
    await controller.create(formData({ name: "React", icon: new File([], "") }));
    await controller.create(new FormData());
    expect(inputs).toEqual([
      { name: "React", icon: null, removeIcon: false },
      { name: "", icon: null, removeIcon: false },
    ]);
  });

  test("選んだアイコンの画像を種類とバイト列にする", async () => {
    const { controller, inputs } = setup();
    await controller.update(
      ID,
      formData({
        name: "React",
        icon: new File([new Uint8Array([1, 2, 3])], "a.png", { type: "image/png" }),
        removeIcon: "on",
      }),
    );
    expect(inputs[0]?.icon?.contentType).toBe("image/png");
    expect(new Uint8Array(inputs[0]?.icon?.data ?? new ArrayBuffer(0))).toEqual(
      new Uint8Array([1, 2, 3]),
    );
    expect(inputs[0]?.removeIcon).toBe(true);
  });

  test("Usecase のエラーはそのまま返す", async () => {
    const error = err(appError("NOT_FOUND", "使用技術が見つかりません"));
    const { controller } = setup({ delete: async () => error });
    expect(await controller.delete(ID)).toEqual(error);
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
