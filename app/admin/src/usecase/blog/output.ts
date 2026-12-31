import type { PublishStatus } from "@portfolio/schema";
import type { Blog, BlogSummary, BlogTag } from "../../domain/blog/blog";

/** アップロードしたメディア */
export type BlogMediaOutput = {
  /** 配信 URL (本文に書く URL) */
  url: string;
};

/** 一覧の項目 (ページ・API から JSON で返せるプレーンなオブジェクト。本文を含まない) */
export type BlogSummaryOutput = {
  id: string;
  title: string;
  /** AI で生成した要約。null = まだ生成していない */
  summary: string | null;
  status: PublishStatus;
  /** 投稿日 (ISO 8601)。null = 一度も公開していない */
  publishedAt: string | null;
  views: number;
  /** 付いているタグ (タグ名の順) */
  tags: BlogTag[];
  /** ISO 8601 */
  createdAt: string;
  /** 編集日 (ISO 8601) */
  updatedAt: string;
};

/** ブログの詳細 */
export type BlogOutput = BlogSummaryOutput & {
  /** 本文 (Markdown) */
  body: string;
};

export const toSummaryOutput = (blog: BlogSummary): BlogSummaryOutput => ({
  id: blog.id,
  title: blog.title,
  summary: blog.summary,
  status: blog.status,
  publishedAt: blog.publishedAt?.toISOString() ?? null,
  views: blog.views,
  tags: blog.tags.map(({ id, name }) => ({ id, name })),
  createdAt: blog.createdAt.toISOString(),
  updatedAt: blog.updatedAt.toISOString(),
});

export const toOutput = (blog: Blog): BlogOutput => ({ ...toSummaryOutput(blog), body: blog.body });
