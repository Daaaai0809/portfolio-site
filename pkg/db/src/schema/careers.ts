import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** 経歴。Home 画面で sort_order の昇順に表示する */
export const careers = sqliteTable(
  "careers",
  {
    /** UUID v7 (サービス層で生成する) */
    id: text("id").primaryKey(),
    /** R2 のオブジェクトキー。未設定時はデフォルトアイコンを表示する */
    iconKey: text("icon_key"),
    /** 所属していた組織名 */
    organization: text("organization").notNull(),
    /** 組織内での部署・所属名 */
    department: text("department"),
    /** 概要 */
    summary: text("summary"),
    /** 開始日 (YYYY-MM-DD) */
    startDate: text("start_date").notNull(),
    /** 終了日 (YYYY-MM-DD)。未設定 = 現在所属中 */
    endDate: text("end_date"),
    /** 表示順 (手動並べ替え) */
    sortOrder: integer("sort_order").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`)
      .$onUpdate(() => new Date()),
  },
  (t) => [index("careers_sort_order_idx").on(t.sortOrder)],
);

export type Career = typeof careers.$inferSelect;
export type NewCareer = typeof careers.$inferInsert;
