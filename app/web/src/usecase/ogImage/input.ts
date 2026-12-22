import { idSchema } from "@portfolio/schema";
import { z } from "zod";

/** タイトルから生成する OGP 画像の入力の検証 */
export const ogImageInputSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1),
  updatedAt: z.date(),
});

/** ブログ記事・Product の OGP 画像の入力 (ID・タイトル・編集日) */
export type OgImageInput = z.input<typeof ogImageInputSchema>;
