import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { technologies } from "./technologies";

/** Product の公開状態 */
export const productStatuses = ["draft", "published"] as const;
export type ProductStatus = (typeof productStatuses)[number];

/** Product (成果物) */
export const products = sqliteTable(
  "products",
  {
    /** UUID v7 (サービス層で生成する)。詳細ページの URL にも使う */
    id: text("id").primaryKey(),
    /** 成果物名 */
    title: text("title").notNull(),
    /** 概要 (Markdown) */
    summary: text("summary").notNull(),
    /** サムネイル画像の R2 のオブジェクトキー */
    thumbnailKey: text("thumbnail_key"),
    /** 公開状態 */
    status: text("status", { enum: productStatuses }).notNull(),
    /** 投稿日。初回公開時にサービス層で設定する。未設定 = 一度も公開していない */
    publishedAt: integer("published_at", { mode: "timestamp" }),
    /** 閲覧数 */
    views: integer("views").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    /** 編集日 */
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`)
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("products_status_published_at_idx").on(t.status, t.publishedAt),
    index("products_views_idx").on(t.views),
  ],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

/**
 * Product と使用技術の中間テーブル
 * NOTE: Product / 使用技術のどちらを削除しても中間テーブルの行のみ CASCADE で削除し、相手側は残す
 */
export const productTechnologies = sqliteTable(
  "product_technologies",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    technologyId: text("technology_id")
      .notNull()
      .references(() => technologies.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.technologyId] }),
    index("product_technologies_technology_id_idx").on(t.technologyId),
  ],
);

export type ProductTechnology = typeof productTechnologies.$inferSelect;
export type NewProductTechnology = typeof productTechnologies.$inferInsert;
