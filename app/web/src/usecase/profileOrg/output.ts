import type { ProfileOrg } from "../../domain/profileOrg/profileOrg";

/** 現在の所属の出力 (RPC で返せるプレーンなオブジェクト) */
export type ProfileOrgOutput = {
  /** 現在の所属。未登録は空 */
  currentOrg: string;
  /** 最後に保存した日時。未登録は null */
  updatedAt: Date | null;
};

/** Domain の現在の所属を出力にする */
export const toOutput = (profileOrg: ProfileOrg): ProfileOrgOutput => ({
  currentOrg: profileOrg.currentOrg,
  updatedAt: profileOrg.updatedAt,
});

/** 未登録のときの出力 */
export const emptyOutput = (): ProfileOrgOutput => ({ currentOrg: "", updatedAt: null });
