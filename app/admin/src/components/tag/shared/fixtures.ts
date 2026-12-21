import { appError, err, ok } from "@portfolio/schema";
import type { ITagApiClient } from "../../../repositories/tag/tagApiClient";
import type { TagResponse } from "../../../controller/tag/schema";

// NOTE: Storybook 用のサンプルデータとモックの保存先

const at = "2026-12-01T00:00:00.000Z";

const tag = (n: number, name: string, blogCount: number): TagResponse => ({
  id: `01a2830f-0bda-729e-85f7-00000000010${n}`,
  name,
  blogCount,
  createdAt: at,
  updatedAt: at,
});

/** タグ名の順 */
export const sampleTags: TagResponse[] = [
  tag(1, "Cloudflare", 4),
  tag(2, "React", 2),
  tag(3, "TypeScript", 7),
  tag(4, "雑記", 0),
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** メモリ上に保存するモック。fail を渡すと、その操作は失敗を返す */
export const createMockApi = (
  initial: TagResponse[],
  { delay = 600, fail = [] }: { delay?: number; fail?: (keyof ITagApiClient)[] } = {},
): ITagApiClient => {
  let tags = [...initial];
  const failure = (message: string) => err(appError("INTERNAL_ERROR", message));

  /** 本番と同じく、必須・文字数・重複を確かめる (本番の検証は web / admin の Usecase で行う) */
  const validate = (name: string, id?: string) => {
    const value = name.trim();
    if (!value) {
      return err(
        appError("VALIDATION_ERROR", "入力内容に誤りがあります", {
          name: ["タグ名を入力してください"],
        }),
      );
    }
    if (tags.some((item) => item.name === value && item.id !== id)) {
      return err(
        appError("CONFLICT", "同じ名前のタグがすでにあります", {
          name: [`「${value}」はすでに使われています`],
        }),
      );
    }
    return ok(value);
  };

  return {
    async get(id) {
      await sleep(delay);
      if (fail.includes("get")) return failure("取得に失敗しました (モック)");
      const found = tags.find((item) => item.id === id);
      return found ? ok(found) : err(appError("NOT_FOUND", "タグが見つかりません"));
    },
    async create({ name }) {
      await sleep(delay);
      if (fail.includes("create")) return failure("保存に失敗しました (モック)");
      const valid = validate(name);
      if (!valid.ok) return valid;
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        name: valid.data,
        blogCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      tags = [...tags, created];
      return ok(created);
    },
    async update(id, { name }) {
      await sleep(delay);
      if (fail.includes("update")) return failure("保存に失敗しました (モック)");
      const base = tags.find((item) => item.id === id);
      if (!base) return err(appError("NOT_FOUND", "タグが見つかりません"));
      const valid = validate(name, id);
      if (!valid.ok) return valid;
      const updated = { ...base, name: valid.data, updatedAt: new Date().toISOString() };
      tags = tags.map((item) => (item.id === id ? updated : item));
      return ok(updated);
    },
    async delete(id) {
      await sleep(delay);
      if (fail.includes("delete")) return failure("削除に失敗しました (モック)");
      tags = tags.filter((item) => item.id !== id);
      return ok(null);
    },
  };
};
