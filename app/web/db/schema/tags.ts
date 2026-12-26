import { sql } from "void/db";
import { integer, sqliteTable, text } from "void/schema-d1";

/** タグ */
export const tags = sqliteTable("tags", {
  /** UUID v7 (サービス層で生成する) */
  id: text("id").primaryKey(),
  /** タグ名 (一意) */
  name: text("name").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
});

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
