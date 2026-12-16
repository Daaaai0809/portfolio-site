import { z } from "zod";

/** `YYYY-MM-DD` 形式の日付 (存在しない日付は不可) */
export const dateSchema = z.iso.date();
export type DateString = z.infer<typeof dateSchema>;
