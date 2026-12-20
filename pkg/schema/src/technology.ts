import { z } from "zod";
import { imageKeySchema } from "./image";

/** 使用技術のアイコン (R2 のオブジェクトキー)。種別 technologies の画像のみ受け付ける。未設定は null */
export const technologyIconKeySchema = imageKeySchema
  .refine((key) => key.startsWith("technologies/"), "使用技術のアイコンの画像ではありません")
  .nullish()
  .transform((key) => key ?? null);

const NAME_REQUIRED = "技術名を入力してください";

/**
 * 使用技術の作成・編集の入力 (admin → AdminService)。編集はすべての項目を置き換える
 * - 技術名は必須 (前後の空白は除く)。一意かどうかはサービス層で確かめる
 * - アイコンは任意。先に画像のアップロード (種別 technologies) で保存し、そのキーを渡す
 */
export const technologyInputSchema = z.object({
  name: z.string({ error: NAME_REQUIRED }).trim().min(1, NAME_REQUIRED),
  iconKey: technologyIconKeySchema,
});
export type TechnologyInput = z.input<typeof technologyInputSchema>;
export type ParsedTechnologyInput = z.output<typeof technologyInputSchema>;
