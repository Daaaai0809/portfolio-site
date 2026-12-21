import type { ProfileOrg } from "../../domain/profileOrg/profileOrg";

/** 現在の所属の出力 (ページ・API から JSON で返せるプレーンなオブジェクト) */
export type ProfileOrgOutput = {
  /** 現在の所属。未登録は空 */
  currentOrg: string;
  /** 最後に保存した日時 (ISO 8601)。未登録は null */
  updatedAt: string | null;
};

export const toOutput = (profileOrg: ProfileOrg): ProfileOrgOutput => ({
  currentOrg: profileOrg.currentOrg,
  updatedAt: profileOrg.updatedAt?.toISOString() ?? null,
});
