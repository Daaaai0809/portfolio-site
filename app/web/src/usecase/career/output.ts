import type { Career } from "../../domain/career/career";

/** 経歴の出力 (RPC で返せるプレーンなオブジェクト) */
export type CareerOutput = {
  id: string;
  /** アイコンの画像のキー。未設定は null */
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
  createdAt: Date;
  updatedAt: Date;
};

/** Domain の経歴を出力にする。iconUrl はアイコンの配信 URL (未設定ならデフォルトアイコン) */
export const toOutput = (career: Career, iconUrl: string): CareerOutput => ({
  id: career.id,
  iconKey: career.iconKey,
  iconUrl,
  organization: career.organization,
  department: career.department,
  summary: career.summary,
  startDate: career.startDate,
  endDate: career.endDate,
  sortOrder: career.sortOrder,
  createdAt: career.createdAt,
  updatedAt: career.updatedAt,
});
