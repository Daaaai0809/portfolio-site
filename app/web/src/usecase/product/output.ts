import type { PublishStatus } from "@portfolio/schema";
import { productOgImagePath } from "../../domain/ogImage/ogImage";
import type { Product } from "../../domain/product/product";

/** Product に紐づく使用技術 */
export type ProductTechnologyOutput = {
  id: string;
  name: string;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
};

/** Product の一覧の項目 (概要を含まない。RPC で返せるプレーンなオブジェクト) */
export type ProductSummaryOutput = {
  id: string;
  title: string;
  /** サムネイルの画像のキー。未設定は null */
  thumbnailKey: string | null;
  /** サムネイルの配信 URL。未設定は null */
  thumbnailUrl: string | null;
  status: PublishStatus;
  /** 投稿日 (初回の公開日時)。null = 一度も公開していない */
  publishedAt: Date | null;
  views: number;
  /** 紐づく使用技術 (技術名の順) */
  technologies: ProductTechnologyOutput[];
  createdAt: Date;
  /** 編集日 */
  updatedAt: Date;
  /** OGP 画像のパス (`/products/:id/og.png?v=<編集日>`) */
  ogImagePath: string;
};

/** Product の詳細 */
export type ProductOutput = ProductSummaryOutput & {
  /** 概要 (Markdown)。HTML への変換は表示側 (@portfolio/markdown の Markdown) で行う */
  summary: string;
};

/** 画像のキーから配信 URL を求める */
export type ImageUrlResolver = {
  /** サムネイルの配信 URL。未設定は null */
  thumbnailUrl(key: string | null): string | null;
  /** 使用技術のアイコンの配信 URL。未設定ならデフォルトアイコン */
  iconUrl(key: string | null): string;
};

export const toSummaryOutput = (
  product: Product,
  urls: ImageUrlResolver,
): ProductSummaryOutput => ({
  id: product.id,
  title: product.title,
  thumbnailKey: product.thumbnailKey,
  thumbnailUrl: urls.thumbnailUrl(product.thumbnailKey),
  status: product.status,
  publishedAt: product.publishedAt,
  views: product.views,
  technologies: product.technologies.map((technology) => ({
    id: technology.id,
    name: technology.name,
    iconUrl: urls.iconUrl(technology.iconKey),
  })),
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  ogImagePath: productOgImagePath(product.id, product.updatedAt),
});

export const toOutput = (product: Product, urls: ImageUrlResolver): ProductOutput => ({
  ...toSummaryOutput(product, urls),
  summary: product.summary,
});
