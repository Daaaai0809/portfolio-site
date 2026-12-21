import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** admin_profile_org の行の ID。行は常に 1 行だけ持つ */
export const ADMIN_PROFILE_ORG_ID = 1;

/**
 * Home の About に表示する現在の所属。admin の Home から編集する
 * NOTE: 複数の行を持たない (id は常に 1。CHECK 制約で 2 行目を入れられないようにする)
 */
export const adminProfileOrg = sqliteTable(
  "admin_profile_org",
  {
    /** 常に 1 */
    id: integer("id").primaryKey(),
    /** 現在の所属 (例: 大学名・研究科・専攻・学年) */
    currentOrg: text("current_org").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`)
      .$onUpdate(() => new Date()),
  },
  (t) => [check("admin_profile_org_single_row", sql`${t.id} = 1`)],
);

export type AdminProfileOrg = typeof adminProfileOrg.$inferSelect;
export type NewAdminProfileOrg = typeof adminProfileOrg.$inferInsert;
