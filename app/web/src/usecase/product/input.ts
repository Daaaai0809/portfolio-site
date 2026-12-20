import type { ProductInput, ProductListQueryInput } from "@portfolio/schema";

/** Product の作成・編集の入力。編集はすべての項目を置き換える */
export type ProductContentInput = ProductInput;

/** Product の一覧の検索条件 (URL クエリの文字列も受け付ける) */
export type ProductListQuery = ProductListQueryInput;

/** 一覧で扱う Product の範囲 */
export type ProductListScope = {
  /** 下書きを含めるか。false なら公開済みだけを返し、状態の絞り込みは無視する */
  includeDrafts: boolean;
};

/** 公開サイトでの閲覧の情報 */
export type ProductViewInput = {
  /** 閲覧した User-Agent。bot なら閲覧数を加算しない */
  userAgent?: string | null;
};
