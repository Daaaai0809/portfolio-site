import { v7 } from "uuid";
import { z } from "zod";

/** 全テーブルの主キーに使う UUID v7 */
export const idSchema = z.uuidv7();
export type Id = z.infer<typeof idSchema>;

/** UUID v7 を生成する。同一プロセス内では単調増加する */
export const generateId = (): Id => v7();

export const isId = (value: unknown): value is Id => idSchema.safeParse(value).success;
