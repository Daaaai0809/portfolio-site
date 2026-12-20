import { appError, err, ok, type Result } from "@portfolio/schema";
import type { CareerResponse } from "../../../controller/career/schema";
import type { ICareerApiClient } from "../../../repositories/career/careerApiClient";

// NOTE: Storybook 用のサンプルデータとモックの保存先

const icon = (color: string, letter: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${color}"/><text x="24" y="31" font-size="20" text-anchor="middle" fill="#fff" font-family="sans-serif">${letter}</text></svg>`,
  )}`;

const DEFAULT_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#d4d4d8"/><circle cx="24" cy="19" r="8" fill="#fff"/><path d="M10 42c2-9 8-13 14-13s12 4 14 13" fill="#fff"/></svg>',
)}`;

const at = "2026-12-01T00:00:00.000Z";

export const sampleCareers: CareerResponse[] = [
  {
    id: "01a2830f-0bda-729e-85f7-000000000001",
    iconKey: "careers/01a2830f-0bda-729e-85f7-000000000001.png",
    iconUrl: icon("#4f46e5", "S"),
    organization: "株式会社サンプル",
    department: "プロダクト開発部",
    summary:
      "Web アプリケーションのフロントエンド・バックエンドの開発を担当。\nCloudflare Workers 上のサービスの設計から運用まで。",
    startDate: "2024-04-01",
    endDate: null,
    sortOrder: 0,
    createdAt: at,
    updatedAt: at,
  },
  {
    id: "01a2830f-0bda-729e-85f7-000000000002",
    iconKey: "careers/01a2830f-0bda-729e-85f7-000000000002.png",
    iconUrl: icon("#059669", "研"),
    organization: "〇〇大学大学院",
    department: "情報理工学研究科",
    summary: "分散システムの研究。",
    startDate: "2022-04-01",
    endDate: "2024-03-31",
    sortOrder: 1,
    createdAt: at,
    updatedAt: at,
  },
  {
    id: "01a2830f-0bda-729e-85f7-000000000003",
    iconKey: null,
    iconUrl: DEFAULT_ICON,
    organization: "〇〇大学",
    department: null,
    summary: null,
    startDate: "2018-04-01",
    endDate: "2022-03-31",
    sortOrder: 2,
    createdAt: at,
    updatedAt: at,
  },
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/** フォームの内容を簡易に検証する (本番の検証は web / admin の Usecase で行う) */
const validate = (form: FormData): Result<null> => {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(form, "organization")) fieldErrors.organization = ["組織名を入力してください"];
  if (!text(form, "startDate"))
    fieldErrors.startDate = ["開始日を YYYY-MM-DD 形式の日付で入力してください"];
  const end = text(form, "endDate");
  if (end && end < text(form, "startDate"))
    fieldErrors.endDate = ["終了日は開始日以降の日付にしてください"];
  return Object.keys(fieldErrors).length > 0
    ? err(appError("VALIDATION_ERROR", "入力内容に誤りがあります", fieldErrors))
    : ok(null);
};

const fromForm = (form: FormData, base?: CareerResponse): CareerResponse => {
  const file = form.get("icon");
  const hasFile = typeof file === "object" && file !== null && file.size > 0;
  const removeIcon = form.get("removeIcon") === "on";
  const keepIcon = base && base.iconKey !== null && !removeIcon;
  return {
    id: base?.id ?? crypto.randomUUID(),
    iconKey: hasFile ? "careers/new.png" : keepIcon ? base.iconKey : null,
    iconUrl: hasFile ? URL.createObjectURL(file) : keepIcon ? base.iconUrl : DEFAULT_ICON,
    organization: text(form, "organization"),
    department: text(form, "department") || null,
    summary: text(form, "summary") || null,
    startDate: text(form, "startDate"),
    endDate: text(form, "endDate") || null,
    sortOrder: base?.sortOrder ?? 0,
    createdAt: base?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

/** メモリ上に保存するモック。fail を渡すと、その操作は失敗を返す */
export const createMockApi = (
  initial: CareerResponse[],
  { delay = 600, fail = [] }: { delay?: number; fail?: (keyof ICareerApiClient)[] } = {},
): ICareerApiClient => {
  let careers = [...initial];
  const failure = (message: string) => err(appError("INTERNAL_ERROR", message));
  return {
    async create(form) {
      await sleep(delay);
      if (fail.includes("create")) return failure("保存に失敗しました (モック)");
      const valid = validate(form);
      if (!valid.ok) return valid;
      const career = { ...fromForm(form), sortOrder: careers.length };
      careers = [...careers, career];
      return ok(career);
    },
    async update(id, form) {
      await sleep(delay);
      if (fail.includes("update")) return failure("保存に失敗しました (モック)");
      const valid = validate(form);
      if (!valid.ok) return valid;
      const base = careers.find((career) => career.id === id);
      if (!base) return err(appError("NOT_FOUND", "経歴が見つかりません"));
      const career = fromForm(form, base);
      careers = careers.map((item) => (item.id === id ? career : item));
      return ok(career);
    },
    async delete(id) {
      await sleep(delay);
      if (fail.includes("delete")) return failure("削除に失敗しました (モック)");
      careers = careers.filter((career) => career.id !== id);
      return ok(null);
    },
    async reorder(ids) {
      await sleep(delay);
      if (fail.includes("reorder"))
        return err(
          appError(
            "CONFLICT",
            "経歴の一覧が更新されています。再読み込みしてから並べ替えてください",
          ),
        );
      careers = ids.flatMap((id, index) => {
        const career = careers.find((item) => item.id === id);
        return career ? [{ ...career, sortOrder: index }] : [];
      });
      return ok(careers);
    },
  };
};
