// NOTE: admin の API (FE - BE 間) の型。ブラウザで動くコード (island・api client) からも参照するため、型だけを置く (サーバー側のコードを import しない)
import type { PublishStatus } from "@portfolio/schema";

/** ブログの作成・編集のリクエスト (JSON) */
export type BlogRequest = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  /** 公開 (published) / 下書き (draft) */
  status: string;
  tagIds: string[];
};

/** リンクカードの OGP の取得のリクエスト (JSON) */
export type BlogLinkCardsRequest = {
  urls: string[];
};

/** ブログに付いているタグ */
export type BlogTagResponse = {
  id: string;
  name: string;
};

/** ブログの一覧の項目のレスポンス (本文を含まない) */
export type BlogSummaryResponse = {
  id: string;
  title: string;
  /** AI で生成した要約。null = まだ生成していない */
  summary: string | null;
  status: PublishStatus;
  /** 投稿日 (ISO 8601)。null = 一度も公開していない */
  publishedAt: string | null;
  views: number;
  /** 付いているタグ (タグ名の順) */
  tags: BlogTagResponse[];
  /** ISO 8601 */
  createdAt: string;
  /** 編集日 (ISO 8601) */
  updatedAt: string;
};

/** ブログの詳細のレスポンス */
export type BlogResponse = BlogSummaryResponse & {
  /** 本文 (Markdown) */
  body: string;
};

/** 本文に挿入するメディア (画像・動画) のアップロードのレスポンス */
export type BlogMediaResponse = {
  /** 配信 URL (本文に書く URL) */
  url: string;
};
