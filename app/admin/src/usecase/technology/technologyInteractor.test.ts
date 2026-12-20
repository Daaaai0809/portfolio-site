import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import type { IStorage, StoredFile } from "../../domain/storage/storage";
import { Technology, type TechnologyContent } from "../../domain/technology/technology";
import type { ITechnologyRepository } from "../../domain/technology/technologyRepository";
import { type TechnologyFormInput, TechnologyInteractor } from ".";

// NOTE: Infra (web の AdminService を呼ぶ repository・storage) はメモリ上のモックにする

const ID = "0193b2c4-0000-7000-8000-000000000001";
const AT = new Date("2026-12-01T00:00:00.000Z");
const DEFAULT_URL = "/images/default-icon.svg";

const technology = (content: Partial<TechnologyContent> = {}, productCount = 3) =>
  new Technology({
    id: ID,
    name: "TypeScript",
    iconKey: null,
    ...content,
    iconUrl: content.iconKey ? `https://example.com/assets/${content.iconKey}` : DEFAULT_URL,
    productCount,
    createdAt: AT,
    updatedAt: AT,
  });

const form = (input: Partial<TechnologyFormInput> = {}): TechnologyFormInput => ({
  name: "TypeScript",
  icon: null,
  removeIcon: false,
  ...input,
});

const ICON = { contentType: "image/png", data: new ArrayBuffer(4) };
const NEW_KEY = "technologies/new.png";

type Options = {
  stored?: Technology;
  saveResult?: Result<{ key: string; url: string }>;
  createResult?: Result<Technology>;
  updateResult?: Result<Technology>;
};

const setup = ({ stored = technology(), saveResult, createResult, updateResult }: Options = {}) => {
  const saved: StoredFile[] = [];
  const deleted: string[] = [];
  const created: TechnologyContent[] = [];
  const updated: TechnologyContent[] = [];
  const storage: IStorage = {
    async save(file) {
      saved.push(file);
      return saveResult ?? ok({ key: NEW_KEY, url: `https://example.com/assets/${NEW_KEY}` });
    },
    async saveStream() {
      throw new Error("使わない");
    },
    async delete(key) {
      deleted.push(key);
      return ok(null);
    },
  };
  const repository: ITechnologyRepository = {
    findAll: async () => ok([stored]),
    findById: async (id) =>
      id === stored.id
        ? ok(technology(stored.content, stored.productCount))
        : err(appError("NOT_FOUND", "使用技術が見つかりません")),
    create: async (content) => {
      created.push(content);
      return createResult ?? ok(technology(content, 0));
    },
    update: async (item) => {
      updated.push(item.content);
      return updateResult ?? ok(technology(item.content, item.productCount));
    },
    delete: async () => ok(null),
  };
  return {
    interactor: new TechnologyInteractor(repository, storage),
    saved,
    deleted,
    created,
    updated,
  };
};

const conflict = err(
  appError("CONFLICT", "同じ名前の使用技術がすでにあります", { name: ["重複"] }),
);

describe("TechnologyInteractor", () => {
  test("一覧・詳細はプレーンなオブジェクト (日時は ISO 文字列) で返す", async () => {
    const { interactor } = setup({ stored: technology({ iconKey: "technologies/a.png" }) });
    const expected = {
      id: ID,
      name: "TypeScript",
      iconKey: "technologies/a.png",
      iconUrl: "https://example.com/assets/technologies/a.png",
      productCount: 3,
      createdAt: AT.toISOString(),
      updatedAt: AT.toISOString(),
    };
    expect(await interactor.list()).toEqual(ok([expected]));
    expect(await interactor.get(ID)).toEqual(ok(expected));
  });

  test("作成はアイコンを種別 technologies で保存し、そのキーと前後の空白を除いた技術名で作る", async () => {
    const { interactor, saved, created } = setup();
    const result = await interactor.create(form({ name: "  React  ", icon: ICON }));
    expect(result.ok && result.data).toMatchObject({ name: "React", iconKey: NEW_KEY });
    expect(saved).toEqual([{ kind: "technologies", ...ICON }]);
    expect(created).toEqual([{ name: "React", iconKey: NEW_KEY }]);
  });

  test("アイコンを選んでいなければ保存せず、アイコンなしで作る", async () => {
    const { interactor, saved, created } = setup();
    await interactor.create(form());
    expect(saved).toEqual([]);
    expect(created).toEqual([{ name: "TypeScript", iconKey: null }]);
  });

  test("技術名が空なら画像を保存せず、技術名の欄のエラーを返す", async () => {
    const { interactor, saved, created, updated } = setup();
    const result = await interactor.create(form({ name: " ", icon: ICON }));
    expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
    expect(!result.ok && result.error.fieldErrors?.name?.length).toBeGreaterThan(0);
    expect((await interactor.update(ID, form({ name: "", icon: ICON }))).ok).toBe(false);
    expect(saved).toEqual([]);
    expect(created).toEqual([]);
    expect(updated).toEqual([]);
  });

  test("画像の保存のエラーはアイコンの欄に出し、使用技術を作らない", async () => {
    const { interactor, created } = setup({
      saveResult: err(
        appError("VALIDATION_ERROR", "画像の形式が正しくありません", {
          contentType: ["PNG / JPEG / WebP / SVG のいずれかにしてください"],
        }),
      ),
    });
    const result = await interactor.create(form({ icon: ICON }));
    expect(!result.ok && result.error.fieldErrors).toEqual({
      icon: ["PNG / JPEG / WebP / SVG のいずれかにしてください"],
    });
    expect(created).toEqual([]);
  });

  test("作成・編集に失敗したら保存した画像を削除し、エラーを返す (アイコンのエラーはアイコンの欄)", async () => {
    const iconMissing = err(
      appError("VALIDATION_ERROR", "アイコンの画像が見つかりません", { iconKey: ["再度"] }),
    );
    const { interactor, deleted } = setup({ createResult: conflict, updateResult: iconMissing });
    expect(await interactor.create(form({ icon: ICON }))).toEqual(conflict);
    const result = await interactor.update(ID, form({ icon: ICON }));
    expect(!result.ok && result.error.fieldErrors).toEqual({ icon: ["再度"] });
    expect(deleted).toEqual([NEW_KEY, NEW_KEY]);
  });

  test("編集はアイコンを選べば差し替え、removeIcon なら外し、どちらでもなければ保つ。Product の件数は保つ", async () => {
    const stored = technology({ iconKey: "technologies/old.png" });

    const replaced = setup({ stored });
    const result = await replaced.interactor.update(ID, form({ name: "TS", icon: ICON }));
    expect(result.ok && result.data).toMatchObject({ name: "TS", productCount: 3 });
    expect(replaced.updated).toEqual([{ name: "TS", iconKey: NEW_KEY }]);

    const removed = setup({ stored });
    await removed.interactor.update(ID, form({ removeIcon: true }));
    expect(removed.updated).toEqual([{ name: "TypeScript", iconKey: null }]);

    const kept = setup({ stored });
    await kept.interactor.update(ID, form());
    expect(kept.updated).toEqual([{ name: "TypeScript", iconKey: "technologies/old.png" }]);
    // NOTE: 古いアイコンの削除は web が行う
    expect([...replaced.deleted, ...removed.deleted, ...kept.deleted]).toEqual([]);
  });

  test("存在しない使用技術の編集は画像を保存せず NOT_FOUND を返す", async () => {
    const { interactor, saved } = setup();
    const result = await interactor.update("unknown", form({ icon: ICON }));
    expect(!result.ok && result.error.code).toBe("NOT_FOUND");
    expect(saved).toEqual([]);
  });
});
