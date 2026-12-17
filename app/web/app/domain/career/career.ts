/** 経歴 */
export type Career = {
  /** UUID v7 */
  id: string;
  /** アイコンの画像のキー。未設定は null (デフォルトアイコンを表示する) */
  iconKey: string | null;
  /** 所属していた組織名 */
  organization: string;
  /** 組織内での部署・所属名 */
  department: string | null;
  /** 概要 */
  summary: string | null;
  /** 開始日 (YYYY-MM-DD) */
  startDate: string;
  /** 終了日 (YYYY-MM-DD)。null = 現在所属中 */
  endDate: string | null;
  /** 表示順 (0 始まり。小さいほど先に表示する) */
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

/** 経歴の内容 (作成・編集で指定する項目) */
export type CareerContent = Pick<
  Career,
  "iconKey" | "organization" | "department" | "summary" | "startDate" | "endDate"
>;
