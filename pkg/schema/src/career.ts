import { z } from "zod";
import { idSchema } from "./id";
import { imageKeySchema } from "./image";

/** 前後の空白を除き、空文字は null (未設定) にする任意のテキスト */
const optionalTextSchema = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value ? value : null));

/** 経歴のアイコン (R2 のオブジェクトキー)。種別 careers の画像のみ受け付ける。未設定は null */
export const careerIconKeySchema = imageKeySchema
  .refine((key) => key.startsWith("careers/"), "経歴のアイコンの画像ではありません")
  .nullish()
  .transform((key) => key ?? null);

const ORGANIZATION_REQUIRED = "組織名を入力してください";

/**
 * 経歴の作成・編集の入力 (admin → AdminService)。編集はすべての項目を置き換える
 * - 組織名・開始日は必須
 * - 終了日は未設定 (null) = 現在所属中。設定するなら開始日以降
 */
export const careerInputSchema = z
  .object({
    iconKey: careerIconKeySchema,
    organization: z.string({ error: ORGANIZATION_REQUIRED }).trim().min(1, ORGANIZATION_REQUIRED),
    department: optionalTextSchema,
    summary: optionalTextSchema,
    startDate: z.iso.date({ error: "開始日を YYYY-MM-DD 形式の日付で入力してください" }),
    endDate: z
      .union([
        z.iso.date({ error: "終了日を YYYY-MM-DD 形式の日付で入力してください" }),
        z.literal(""),
      ])
      .nullish()
      .transform((date) => (date ? date : null)),
  })
  .refine(({ startDate, endDate }) => endDate === null || endDate >= startDate, {
    message: "終了日は開始日以降の日付にしてください",
    path: ["endDate"],
    // NOTE: 日付の形式が正しくないときは比べない (形式のエラーだけを出す)
    when: (payload) => payload.issues.length === 0,
  });
export type CareerInput = z.input<typeof careerInputSchema>;
export type ParsedCareerInput = z.output<typeof careerInputSchema>;

/** 経歴の並べ替えの入力。表示順に並べたすべての経歴の ID */
export const careerReorderInputSchema = z
  .array(idSchema)
  .refine((ids) => new Set(ids).size === ids.length, "同じ経歴が重複しています");
export type CareerReorderInput = z.input<typeof careerReorderInputSchema>;
