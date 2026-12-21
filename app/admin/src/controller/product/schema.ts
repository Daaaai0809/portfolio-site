// NOTE: admin の API (FE - BE 間) の型。ブラウザで動くコード (island・api client) からも参照するため、型だけを置く (サーバー側のコードを import しない)
import type { PublishStatus } from "@portfolio/schema";

/**
 * Product の作成・編集のリクエスト (multipart/form-data の項目)
 * - title: タイトル
 * - summary: 概要 (Markdown)
 * - status: 公開 (published) / 下書き (draft)
 * - technologyIds: 紐付ける既存の使用技術の ID (複数)
 * - newTechnologyNames: 保存と同時に登録して紐付ける使用技術の名前 (複数)
 * - thumbnail: 新しく選んだサムネイルの画像 (ファイル)。選んでいなければ空
 * - removeThumbnail: "on" なら登録済みのサムネイルを外す (編集のみ)
 */
export type ProductFormField =
  | "title"
  | "summary"
  | "status"
  | "technologyIds"
  | "newTechnologyNames"
  | "thumbnail"
  | "removeThumbnail";

/** リンクカードの OGP の取得のリクエスト (JSON) */
export type ProductLinkCardsRequest = {
  urls: string[];
};

/** Product に紐づく使用技術 */
export type ProductTechnologyResponse = {
  id: string;
  name: string;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
};

/** Product の一覧の項目のレスポンス (概要を含まない) */
export type ProductSummaryResponse = {
  id: string;
  title: string;
  /** サムネイルの画像のキー。未設定は null */
  thumbnailKey: string | null;
  /** サムネイルの配信 URL。未設定は null */
  thumbnailUrl: string | null;
  status: PublishStatus;
  /** 投稿日 (ISO 8601)。null = 一度も公開していない */
  publishedAt: string | null;
  views: number;
  /** 紐づく使用技術 (技術名の順) */
  technologies: ProductTechnologyResponse[];
  /** ISO 8601 */
  createdAt: string;
  /** 編集日 (ISO 8601) */
  updatedAt: string;
};

/** Product の詳細のレスポンス */
export type ProductResponse = ProductSummaryResponse & {
  /** 概要 (Markdown) */
  summary: string;
};

/** 概要に挿入するメディア (画像・動画) のアップロードのレスポンス */
export type ProductMediaResponse = {
  /** 配信 URL (概要に書く URL) */
  url: string;
};
