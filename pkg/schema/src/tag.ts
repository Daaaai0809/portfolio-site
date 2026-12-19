import { z } from "zod";

const NAME_REQUIRED = "タグ名を入力してください";

/** タグの作成・編集の入力 (admin → AdminService)。タグ名は必須 (前後の空白は除く)。一意かどうかはサービス層で確かめる */
export const tagInputSchema = z.object({
  name: z.string({ error: NAME_REQUIRED }).trim().min(1, NAME_REQUIRED),
});
export type TagInput = z.input<typeof tagInputSchema>;
export type ParsedTagInput = z.output<typeof tagInputSchema>;
