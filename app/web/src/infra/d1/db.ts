import { createDb as createVoidDb } from "void/db";

/**
 * D1 binding から DB のクライアント (Void が提供する Drizzle) を生成する
 * NOTE: void/db の createDb は D1 のセッションを使い、既定では最初のクエリからレプリカを読むことがある。
 *       admin で保存した内容がすぐに読めるよう、最初のクエリは必ずプライマリに送る
 */
export const createDb = (d1: D1Database) => createVoidDb(d1, { session: "first-primary" });

export type Database = ReturnType<typeof createDb>;
