import { idSchema } from "@portfolio/schema";
import { z } from "zod";

/** ブログ記事の OGP 画像の入力の検証 */
export const blogOgImageInputSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1),
  updatedAt: z.date(),
});

/** ブログ記事の OGP 画像の入力 (記事 ID・タイトル・編集日) */
export type BlogOgImageInput = z.input<typeof blogOgImageInputSchema>;
