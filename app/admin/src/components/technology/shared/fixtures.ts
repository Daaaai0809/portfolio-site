import { appError, err, ok, type Result } from "@portfolio/schema";
import type { TechnologyResponse } from "../../../controller/technology/schema";
import type { ITechnologyApiClient } from "../../../repositories/technology/technologyApiClient";

// NOTE: Storybook 用のサンプルデータとモックの保存先

const icon = (color: string, letter: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="8" fill="${color}"/><text x="24" y="31" font-size="18" text-anchor="middle" fill="#fff" font-family="sans-serif">${letter}</text></svg>`,
  )}`;

const DEFAULT_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#d4d4d8"/><path d="M18 17l-7 7 7 7M30 17l7 7-7 7" stroke="#fff" stroke-width="3" fill="none"/></svg>',
)}`;

const at = "2026-12-01T00:00:00.000Z";

const technology = (
  n: number,
  name: string,
  productCount: number,
  iconUrl?: string,
): TechnologyResponse => {
  const id = `01a2830f-0bda-729e-85f7-00000000020${n}`;
  return {
    id,
    name,
    iconKey: iconUrl ? `technologies/${id}.svg` : null,
    iconUrl: iconUrl ?? DEFAULT_ICON,
    productCount,
    createdAt: at,
    updatedAt: at,
  };
};

/** 技術名の順 */
export const sampleTechnologies: TechnologyResponse[] = [
  technology(1, "Cloudflare Workers", 3, icon("#f38020", "CF")),
  technology(2, "Go", 0, icon("#00add8", "Go")),
  technology(3, "React", 2, icon("#149eca", "R")),
  technology(4, "TypeScript", 5, icon("#3178c6", "TS")),
  technology(5, "自作ツール", 1),
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const selectedFile = (form: FormData): File | null => {
  const file = form.get("icon");
  return typeof file === "object" && file !== null && file.size > 0 ? file : null;
};

/** メモリ上に保存するモック。fail を渡すと、その操作は失敗を返す */
export const createMockApi = (
  initial: TechnologyResponse[],
  { delay = 600, fail = [] }: { delay?: number; fail?: (keyof ITechnologyApiClient)[] } = {},
): ITechnologyApiClient => {
  let technologies = [...initial];
  const failure = (message: string) => err(appError("INTERNAL_ERROR", message));

  /** 本番と同じく、必須・重複・画像の形式を確かめる (本番の検証は web / admin の Usecase で行う) */
  const validate = (form: FormData, id?: string): Result<string> => {
    const name = text(form, "name");
    const fieldErrors: Record<string, string[]> = {};
    if (!name) fieldErrors.name = ["技術名を入力してください"];
    const file = selectedFile(form);
    if (file && !file.type.startsWith("image/"))
      fieldErrors.icon = ["PNG / JPEG / WebP / SVG のいずれかの画像を選んでください"];
    if (Object.keys(fieldErrors).length > 0)
      return err(appError("VALIDATION_ERROR", "入力内容に誤りがあります", fieldErrors));
    if (technologies.some((item) => item.name === name && item.id !== id)) {
      return err(
        appError("CONFLICT", "同じ名前の使用技術がすでにあります", {
          name: [`「${name}」はすでに使われています`],
        }),
      );
    }
    return ok(name);
  };

  const fromForm = (
    form: FormData,
    name: string,
    base?: TechnologyResponse,
  ): TechnologyResponse => {
    const file = selectedFile(form);
    const keepIcon = base && base.iconKey !== null && form.get("removeIcon") !== "on";
    const id = base?.id ?? crypto.randomUUID();
    return {
      id,
      name,
      iconKey: file ? `technologies/${id}-new` : keepIcon ? base.iconKey : null,
      iconUrl: file ? URL.createObjectURL(file) : keepIcon ? base.iconUrl : DEFAULT_ICON,
      productCount: base?.productCount ?? 0,
      createdAt: base?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  return {
    async get(id) {
      await sleep(delay);
      if (fail.includes("get")) return failure("取得に失敗しました (モック)");
      const found = technologies.find((item) => item.id === id);
      return found ? ok(found) : err(appError("NOT_FOUND", "使用技術が見つかりません"));
    },
    async create(form) {
      await sleep(delay);
      if (fail.includes("create")) return failure("保存に失敗しました (モック)");
      const valid = validate(form);
      if (!valid.ok) return valid;
      const created = fromForm(form, valid.data);
      technologies = [...technologies, created];
      return ok(created);
    },
    async update(id, form) {
      await sleep(delay);
      if (fail.includes("update")) return failure("保存に失敗しました (モック)");
      const base = technologies.find((item) => item.id === id);
      if (!base) return err(appError("NOT_FOUND", "使用技術が見つかりません"));
      const valid = validate(form, id);
      if (!valid.ok) return valid;
      const updated = fromForm(form, valid.data, base);
      technologies = technologies.map((item) => (item.id === id ? updated : item));
      return ok(updated);
    },
    async delete(id) {
      await sleep(delay);
      if (fail.includes("delete")) return failure("削除に失敗しました (モック)");
      technologies = technologies.filter((item) => item.id !== id);
      return ok(null);
    },
  };
};
