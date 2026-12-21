import { z } from "zod";

/** 現在の所属の最大の文字数 */
export const PROFILE_ORG_MAX_LENGTH = 100;

/**
 * 現在の所属の編集の入力 (admin → AdminService)
 * - 前後の空白を除く。空 (未登録と同じ扱い。Home には何も表示しない) も受け付ける
 */
export const profileOrgInputSchema = z.object({
  currentOrg: z
    .string({ error: "所属を入力してください" })
    .trim()
    .max(PROFILE_ORG_MAX_LENGTH, `所属は ${PROFILE_ORG_MAX_LENGTH} 文字以内で入力してください`),
});
export type ProfileOrgInput = z.input<typeof profileOrgInputSchema>;
export type ParsedProfileOrgInput = z.output<typeof profileOrgInputSchema>;
