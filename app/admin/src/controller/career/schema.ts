// NOTE: admin の API (FE - BE 間) の型。ブラウザで動くコード (island・api client) からも参照するため、型だけを置く (サーバー側のコードを import しない)

/**
 * 経歴の作成・編集のリクエスト (multipart/form-data の項目)
 * - organization / department / summary / startDate (YYYY-MM-DD) / endDate (YYYY-MM-DD。空 = 現在所属中)
 * - icon: 新しく選んだアイコンの画像 (ファイル)。選んでいなければ空
 * - removeIcon: "on" なら登録済みのアイコンを外す (編集のみ)
 */
export type CareerFormField =
  | "organization"
  | "department"
  | "summary"
  | "startDate"
  | "endDate"
  | "icon"
  | "removeIcon";

/** 並べ替えのリクエスト (JSON) */
export type CareerReorderRequest = {
  /** 表示順に並べたすべての経歴の ID */
  ids: string[];
};

/** 経歴のレスポンス */
export type CareerResponse = {
  id: string;
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  organization: string;
  department: string | null;
  summary: string | null;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD。null = 現在所属中 */
  endDate: string | null;
  sortOrder: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};
