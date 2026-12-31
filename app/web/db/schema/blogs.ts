import { sql } from "void/db";
import { index, integer, primaryKey, sqliteTable, text } from "void/schema-d1";

import { tags } from "./tags";

/** ブログ記事の公開状態 */
export const blogStatuses = ["draft", "published"] as const;
export type BlogStatus = (typeof blogStatuses)[number];

/** ブログ記事 */
export const blogs = sqliteTable(
  "blogs",
  {
    /** UUID v7 (サービス層で生成する)。詳細ページの URL にも使う */
    id: text("id").primaryKey(),
    /** タイトル */
    title: text("title").notNull(),
    /** 本文 (Markdown) */
    body: text("body").notNull(),
    /** AI で生成した要約。未設定 = まだ生成していない (本文を編集すると未設定に戻し、生成し直す) */
    summary: text("summary"),
    /** 公開状態 */
    status: text("status", { enum: blogStatuses }).notNull(),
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
    index("blogs_status_published_at_idx").on(t.status, t.publishedAt),
    index("blogs_views_idx").on(t.views),
  ],
);

export type Blog = typeof blogs.$inferSelect;
export type NewBlog = typeof blogs.$inferInsert;

/** ブログ記事とタグの中間テーブル */
export const blogTags = sqliteTable(
  "blog_tags",
  {
    blogId: text("blog_id")
      .notNull()
      .references(() => blogs.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.blogId, t.tagId] }), index("blog_tags_tag_id_idx").on(t.tagId)],
);

export type BlogTag = typeof blogTags.$inferSelect;
export type NewBlogTag = typeof blogTags.$inferInsert;
