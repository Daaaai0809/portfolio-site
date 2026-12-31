import type { PublishStatus } from "@portfolio/schema";
import type { Blog, BlogTag } from "../../domain/blog/blog";
import { blogOgImagePath } from "../../domain/ogImage/ogImage";

/** ブログの一覧の項目 (本文を含まない。RPC で返せるプレーンなオブジェクト) */
export type BlogSummaryOutput = {
  id: string;
  title: string;
  /** AI で生成した要約。null = まだ生成していない */
  summary: string | null;
  status: PublishStatus;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  publishedAt: Date | null;
  views: number;
  /** 付いているタグ (タグ名の順) */
  tags: BlogTag[];
  createdAt: Date;
  /** 編集日 */
  updatedAt: Date;
  /** OGP 画像のパス (`/blog/:id/og.png?v=<編集日>`) */
  ogImagePath: string;
};

/** ブログの詳細 */
export type BlogOutput = BlogSummaryOutput & {
  /** 本文 (Markdown)。HTML への変換は表示側 (@portfolio/markdown の Markdown) で行う */
  body: string;
};

export const toSummaryOutput = (blog: Blog): BlogSummaryOutput => ({
  id: blog.id,
  title: blog.title,
  summary: blog.summary,
  status: blog.status,
  publishedAt: blog.publishedAt,
  views: blog.views,
  tags: blog.tags.map((tag) => ({ ...tag })),
  createdAt: blog.createdAt,
  updatedAt: blog.updatedAt,
  ogImagePath: blogOgImagePath(blog.id, blog.updatedAt),
});

export const toOutput = (blog: Blog): BlogOutput => ({ ...toSummaryOutput(blog), body: blog.body });
