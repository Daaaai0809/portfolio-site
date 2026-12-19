import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import { Tag } from "../../domain/tag/tag";
import type { ITagRepository } from "../../domain/tag/tagRepository";
import { TagInteractor } from "./tagInteractor";

// NOTE: Infra (web の AdminService を呼ぶ repository) はメモリ上のモックにする

const ID = "0193b2c4-0000-7000-8000-000000000001";
const AT = new Date("2026-12-01T00:00:00.000Z");

const tag = (name = "TypeScript", blogCount = 2) =>
  new Tag({ id: ID, name, blogCount, createdAt: AT, updatedAt: AT });

const setup = (overrides: Partial<ITagRepository> = {}) => {
  const created: string[] = [];
  const updated: string[] = [];
  const repository: ITagRepository = {
    findAll: async () => ok([tag()]),
    findById: async (id) =>
      id === ID ? ok(tag()) : err(appError("NOT_FOUND", "タグが見つかりません")),
    create: async (name) => {
      created.push(name);
      return ok(tag(name, 0));
    },
    update: async (value) => {
      updated.push(value.name);
      return ok(value);
    },
    delete: async () => ok(null),
    ...overrides,
  };
  return { interactor: new TagInteractor(repository), created, updated };
};

describe("TagInteractor", () => {
  test("一覧・詳細はプレーンなオブジェクトで返す", async () => {
    const { interactor } = setup();
    const expected = {
      id: ID,
      name: "TypeScript",
      blogCount: 2,
      createdAt: AT.toISOString(),
      updatedAt: AT.toISOString(),
    };
    expect(await interactor.list()).toEqual(ok([expected]));
    expect(await interactor.get(ID)).toEqual(ok(expected));
  });

  test("作成はタグ名の前後の空白を除いて保存する", async () => {
    const { interactor, created } = setup();
    const result = await interactor.create({ name: "  React  " });
    expect(result.ok && result.data.name).toBe("React");
    expect(created).toEqual(["React"]);
  });

  test("タグ名が空なら保存せず、タグ名の欄のエラーを返す", async () => {
    const { interactor, created, updated } = setup();
    const result = await interactor.create({ name: "  " });
    expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
    expect(!result.ok && result.error.fieldErrors?.name?.length).toBeGreaterThan(0);
    expect((await interactor.update(ID, { name: "" })).ok).toBe(false);
    expect(created).toEqual([]);
    expect(updated).toEqual([]);
  });

  test("編集は取得したタグのタグ名を変えて保存し、ブログの件数は保つ", async () => {
    const { interactor, updated } = setup();
    const result = await interactor.update(ID, { name: "TS" });
    expect(result.ok && result.data).toMatchObject({ name: "TS", blogCount: 2 });
    expect(updated).toEqual(["TS"]);
  });

  test("保存先のエラー (存在しない・重複) はそのまま返す", async () => {
    const conflict: Result<Tag> = err(
      appError("CONFLICT", "同じ名前のタグがすでにあります", { name: ["重複"] }),
    );
    const { interactor } = setup({ create: async () => conflict, update: async () => conflict });
    expect(await interactor.create({ name: "React" })).toEqual(conflict);
    expect(await interactor.update(ID, { name: "React" })).toEqual(conflict);
    const missing = await interactor.update("unknown", { name: "React" });
    expect(!missing.ok && missing.error.code).toBe("NOT_FOUND");
  });
});
