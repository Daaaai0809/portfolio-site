import type { Career } from "../../domain/career/career";

/** 経歴の出力 (island に JSON で渡せるプレーンなオブジェクト) */
export type CareerOutput = {
  id: string;
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  organization: string;
  department: string | null;
  summary: string | null;
  startDate: string;
  /** null = 現在所属中 */
  endDate: string | null;
  sortOrder: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};

export const toOutput = (career: Career): CareerOutput => ({
  id: career.id,
  iconKey: career.iconKey,
  iconUrl: career.iconUrl,
  organization: career.organization,
  department: career.department,
  summary: career.summary,
  startDate: career.startDate,
  endDate: career.endDate,
  sortOrder: career.sortOrder,
  createdAt: career.createdAt.toISOString(),
  updatedAt: career.updatedAt.toISOString(),
});
