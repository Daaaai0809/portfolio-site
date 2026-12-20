import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** 使用技術 */
export const technologies = sqliteTable("technologies", {
  /** UUID v7 (サービス層で生成する) */
  id: text("id").primaryKey(),
  /** 技術名 (一意) */
  name: text("name").notNull().unique(),
  /** アイコン画像の R2 のオブジェクトキー。未設定時はデフォルトアイコンを表示する */
  iconKey: text("icon_key"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
});

export type Technology = typeof technologies.$inferSelect;
export type NewTechnology = typeof technologies.$inferInsert;
