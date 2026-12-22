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
 * Product のサムネイル画像 (1 つの Product に複数)
 * NOTE: Product を削除すると行は CASCADE で消える。R2 の画像はサービス層で削除する
 */
export const productThumbnails = sqliteTable(
  "product_thumbnails",
  {
    /** UUID v7 (サービス層で生成する) */
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** 画像の R2 のオブジェクトキー */
    imageKey: text("image_key").notNull().unique(),
    /** 表示順 (昇順)。先頭の画像を、1 枚だけ表示する一覧などで使う。削除で番号が飛ぶことがある */
    sortOrder: integer("sort_order").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("product_thumbnails_product_id_sort_order_idx").on(t.productId, t.sortOrder)],
);

export type ProductThumbnail = typeof productThumbnails.$inferSelect;
export type NewProductThumbnail = typeof productThumbnails.$inferInsert;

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
