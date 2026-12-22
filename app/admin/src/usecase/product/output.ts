import type { PublishStatus } from "@portfolio/schema";
import type { Product, ProductSummary, ProductTechnology } from "../../domain/product/product";

/** アップロードしたメディア */
export type ProductMediaOutput = {
  /** 配信 URL (概要に書く URL) */
  url: string;
};

/** 登録済みのサムネイル */
export type ProductThumbnailOutput = {
  id: string;
  /** 配信 URL */
  url: string;
};

/** 一覧の項目 (ページ・API から JSON で返せるプレーンなオブジェクト。概要を含まない) */
export type ProductSummaryOutput = {
  id: string;
  title: string;
  /** 先頭のサムネイルの配信 URL。未設定は null */
  thumbnailUrl: string | null;
  status: PublishStatus;
  /** 投稿日 (ISO 8601)。null = 一度も公開していない */
  publishedAt: string | null;
  views: number;
  /** 紐づく使用技術 (技術名の順) */
  technologies: ProductTechnology[];
  /** ISO 8601 */
  createdAt: string;
  /** 編集日 (ISO 8601) */
  updatedAt: string;
};

/** Product の詳細 */
export type ProductOutput = ProductSummaryOutput & {
  /** 概要 (Markdown) */
  summary: string;
  /** サムネイル (表示順) */
  thumbnails: ProductThumbnailOutput[];
};

export const toSummaryOutput = (product: ProductSummary): ProductSummaryOutput => ({
  id: product.id,
  title: product.title,
  thumbnailUrl: product.thumbnailUrl,
  status: product.status,
  publishedAt: product.publishedAt?.toISOString() ?? null,
  views: product.views,
  technologies: product.technologies.map(({ id, name, iconUrl }) => ({ id, name, iconUrl })),
  createdAt: product.createdAt.toISOString(),
  updatedAt: product.updatedAt.toISOString(),
});

export const toOutput = (product: Product): ProductOutput => ({
  ...toSummaryOutput(product),
  summary: product.summary,
  thumbnails: product.thumbnails.map(({ id, url }) => ({ id, url })),
});
