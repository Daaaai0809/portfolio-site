import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import type { CareerFormInput, ICareerInteractor } from "../../usecase/career/careerInteractor";
import { CareerController } from "./careerController";

// NOTE: Usecase はモックにし、入力の変換と例外の扱いを確かめる

const ID = "0193b2c4-0000-7000-8000-000000000001";

const setup = (overrides: Partial<ICareerInteractor> = {}) => {
  const inputs: CareerFormInput[] = [];
  const reordered: string[][] = [];
  const interactor: ICareerInteractor = {
    list: async () => ok([]),
    create: async (input) => {
      inputs.push(input);
      return ok({} as never);
    },
    update: async (_id, input) => {
      inputs.push(input);
      return ok({} as never);
    },
    delete: async () => ok(null),
    reorder: async (ids) => {
      reordered.push(ids);
      return ok([]);
    },
    ...overrides,
  };
  return { controller: new CareerController(interactor, "admin"), inputs, reordered };
};

const formData = (entries: Record<string, string | File>) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) form.append(key, value);
  return form;
};

describe("CareerController", () => {
  test("admin はすべてのメソッドを呼べる", async () => {
    const { controller } = setup();
    expect(await controller.list()).toEqual(ok([]));
    expect((await controller.create(new FormData())).ok).toBe(true);
    expect((await controller.update(ID, new FormData())).ok).toBe(true);
    expect(await controller.delete(ID)).toEqual(ok(null));
    expect(await controller.reorder({ ids: [ID] })).toEqual(ok([]));
  });

  test("フォームを Usecase の入力にする (空のファイルはアイコン未選択、removeIcon は on のときだけ)", async () => {
    const { controller, inputs } = setup();
    await controller.create(
      formData({
        organization: "株式会社サンプル",
        department: "開発部",
        startDate: "2020-04-01",
        icon: new File([], ""),
      }),
    );
    expect(inputs[0]).toEqual({
      organization: "株式会社サンプル",
      department: "開発部",
      summary: "",
      startDate: "2020-04-01",
      endDate: "",
      icon: null,
      removeIcon: false,
    });
  });

  test("選んだアイコンの画像を種類とバイト列にする", async () => {
    const { controller, inputs } = setup();
    await controller.update(
      ID,
      formData({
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

  test.each([null, {}, { ids: "x" }, { ids: [1, 2] }])(
    "並べ替えの body が正しくなければ Usecase を呼ばずに VALIDATION_ERROR (%p)",
    async (body) => {
      const { controller, reordered } = setup();
      const result = await controller.reorder(body);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("VALIDATION_ERROR");
      expect(reordered).toEqual([]);
    },
  );

  test("Usecase のエラーはそのまま返す", async () => {
    const error = err(appError("NOT_FOUND", "経歴が見つかりません"));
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
      expect(await controller.list()).toEqual(
        err(appError("INTERNAL_ERROR", "予期しないエラーが発生しました")),
      );
    } finally {
      console.error = original;
    }
  });
});
