import type { BlogInput, BlogListQueryInput } from "@portfolio/schema";

/** ブログの作成・編集の入力。編集はすべての項目を置き換える */
export type BlogContentInput = BlogInput;

/** ブログの一覧の検索条件 (URL クエリの文字列も受け付ける) */
export type BlogListQuery = BlogListQueryInput;

/** 一覧で扱うブログの範囲 */
export type BlogListScope = {
  /** 下書きを含めるか。false なら公開済みだけを返し、状態の絞り込みは無視する */
  includeDrafts: boolean;
};

/** 公開サイトでの閲覧の情報 */
export type BlogViewInput = {
  /** 閲覧した User-Agent。bot なら閲覧数を加算しない */
  userAgent?: string | null;
};
