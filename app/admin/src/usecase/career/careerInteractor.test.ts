import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok, type Result } from "@portfolio/schema";
import { Career, type CareerContent } from "../../domain/career/career";
import type { ICareerRepository } from "../../domain/career/careerRepository";
import type { IStorage, StoredFile } from "../../domain/storage/storage";
import { type CareerFormInput, CareerInteractor } from "./careerInteractor";

// NOTE: Infra (web の AdminService を呼ぶ repository・storage) はメモリ上のモックにする

const ID = "0193b2c4-0000-7000-8000-000000000001";
const AT = new Date("2026-12-01T00:00:00.000Z");
const DEFAULT_URL = "https://example.com/images/default-icon.svg";

const career = (content: Partial<CareerContent> = {}, id = ID) =>
  new Career({
    id,
    iconKey: null,
    organization: "株式会社サンプル",
    department: null,
    summary: null,
    startDate: "2020-04-01",
    endDate: null,
    ...content,
    iconUrl: content.iconKey ? `https://example.com/assets/${content.iconKey}` : DEFAULT_URL,
    sortOrder: 0,
    createdAt: AT,
    updatedAt: AT,
  });

const form = (input: Partial<CareerFormInput> = {}): CareerFormInput => ({
  organization: "株式会社サンプル",
  department: "",
  summary: "",
  startDate: "2020-04-01",
  endDate: "",
  icon: null,
  removeIcon: false,
  ...input,
});

const ICON = { contentType: "image/png", data: new ArrayBuffer(4) };

type Options = {
  stored?: Career[];
  saveResult?: Result<{ key: string; url: string }>;
  createResult?: Result<Career>;
  updateResult?: Result<Career>;
};

const setup = ({ stored = [], saveResult, createResult, updateResult }: Options = {}) => {
  const saved: StoredFile[] = [];
  const deleted: string[] = [];
  const created: CareerContent[] = [];
  const updated: CareerContent[] = [];
  const storage: IStorage = {
    async save(file) {
      saved.push(file);
      return (
        saveResult ?? ok({ key: "careers/new.png", url: "https://example.com/careers/new.png" })
      );
    },
    async delete(key) {
      deleted.push(key);
      return ok(null);
    },
  };
  const repository: ICareerRepository = {
    async findAll() {
      return ok(stored);
    },
    async findById(id) {
      const found = stored.find((item) => item.id === id);
      return found
        ? ok(career(found.content, found.id))
        : err(appError("NOT_FOUND", "経歴が見つかりません"));
    },
    async create(content) {
      created.push(content);
      return createResult ?? ok(career(content));
    },
    async update(item) {
      updated.push(item.content);
      return updateResult ?? ok(career(item.content, item.id));
    },
    async delete() {
      return ok(null);
    },
    async reorder(ids) {
      return ok(ids.map((id) => career({}, id)));
    },
  };
  return {
    interactor: new CareerInteractor(repository, storage),
    saved,
    deleted,
    created,
    updated,
  };
};

describe("CareerInteractor", () => {
  test("list は経歴をプレーンなオブジェクト (日時は ISO 文字列) にして返す", async () => {
    const { interactor } = setup({ stored: [career({ iconKey: "careers/a.png" })] });
    const result = await interactor.list();
    expect(result).toEqual(
      ok([
        {
          id: ID,
          iconKey: "careers/a.png",
          iconUrl: "https://example.com/assets/careers/a.png",
          organization: "株式会社サンプル",
          department: null,
          summary: null,
          startDate: "2020-04-01",
          endDate: null,
          sortOrder: 0,
          createdAt: AT.toISOString(),
          updatedAt: AT.toISOString(),
        },
      ]),
    );
  });

  describe("create", () => {
    test("空欄の任意項目は null にして保存する", async () => {
      const { interactor, created, saved } = setup();
      const result = await interactor.create(form({ department: "  ", summary: "" }));
      expect(result.ok).toBe(true);
      expect(saved).toEqual([]);
      expect(created).toEqual([
        {
          iconKey: null,
          organization: "株式会社サンプル",
          department: null,
          summary: null,
          startDate: "2020-04-01",
          endDate: null,
        },
      ]);
    });

    test("アイコンを選んでいれば careers として保存し、そのキーで作成する", async () => {
      const { interactor, created, saved } = setup();
      await interactor.create(form({ icon: ICON }));
      expect(saved).toEqual([{ kind: "careers", ...ICON }]);
      expect(created[0]?.iconKey).toBe("careers/new.png");
    });

    test("入力に誤りがあれば、アイコンを保存せずにフィールドごとのエラーを返す", async () => {
      const { interactor, created, saved } = setup();
      const result = await interactor.create(
        form({ organization: "", endDate: "2019-01-01", icon: ICON }),
      );
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe("VALIDATION_ERROR");
      expect(Object.keys(result.error.fieldErrors ?? {})).toContain("organization");
      expect(saved).toEqual([]);
      expect(created).toEqual([]);
    });

    test("アイコンの保存のエラーはフォームの「アイコン」欄に出す", async () => {
      const { interactor, created } = setup({
        saveResult: err(
          appError("VALIDATION_ERROR", "入力内容に誤りがあります", {
            contentType: ["対応していない形式の画像です"],
          }),
        ),
      });
      const result = await interactor.create(form({ icon: ICON }));
      expect(result).toEqual(
        err(
          appError("VALIDATION_ERROR", "入力内容に誤りがあります", {
            icon: ["対応していない形式の画像です"],
          }),
        ),
      );
      expect(created).toEqual([]);
    });

    test("作成に失敗したら、保存したアイコンを削除してエラーを返す", async () => {
      const { interactor, deleted } = setup({
        createResult: err(
          appError("VALIDATION_ERROR", "入力内容に誤りがあります", { iconKey: ["不正なキー"] }),
        ),
      });
      const result = await interactor.create(form({ icon: ICON }));
      expect(deleted).toEqual(["careers/new.png"]);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.fieldErrors).toEqual({ icon: ["不正なキー"] });
    });
  });

  describe("update", () => {
    const stored = [career({ iconKey: "careers/old.png", department: "開発部" })];

    test("アイコンを選んでいなければ、登録済みのアイコンのまま内容を保存する", async () => {
      const { interactor, updated, saved } = setup({ stored });
      const result = await interactor.update(ID, form({ department: "開発本部" }));
      expect(result.ok).toBe(true);
      expect(saved).toEqual([]);
      expect(updated[0]).toMatchObject({ iconKey: "careers/old.png", department: "開発本部" });
    });

    test("新しいアイコンを選んでいれば差し替える (removeIcon より優先する)", async () => {
      const { interactor, updated } = setup({ stored });
      await interactor.update(ID, form({ icon: ICON, removeIcon: true }));
      expect(updated[0]?.iconKey).toBe("careers/new.png");
    });

    test("removeIcon ならアイコンを外す", async () => {
      const { interactor, updated } = setup({ stored });
      await interactor.update(ID, form({ removeIcon: true }));
      expect(updated[0]?.iconKey).toBeNull();
    });

    test("経歴が無ければ、アイコンを保存せずに NOT_FOUND", async () => {
      const { interactor, saved } = setup({ stored: [] });
      const result = await interactor.update(ID, form({ icon: ICON }));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("NOT_FOUND");
      expect(saved).toEqual([]);
    });

    test("保存に失敗したら、新しく保存したアイコンを削除する (古いアイコンは消さない)", async () => {
      const { interactor, deleted } = setup({
        stored,
        updateResult: err(appError("CONFLICT", "経歴が更新されています")),
      });
      const result = await interactor.update(ID, form({ icon: ICON }));
      expect(result).toEqual(err(appError("CONFLICT", "経歴が更新されています")));
      expect(deleted).toEqual(["careers/new.png"]);
    });
  });

  test("reorder は並べ替えた一覧を返す", async () => {
    const { interactor } = setup();
    const other = "0193b2c4-0000-7000-8000-000000000002";
    const result = await interactor.reorder([other, ID]);
    expect(result.ok && result.data.map((item) => item.id)).toEqual([other, ID]);
  });
});
