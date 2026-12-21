import type { ProfileOrg } from "./profileOrg";

/** 現在の所属の永続化 (1 件だけ持つ) */
export interface IProfileOrgRepository {
  /** 現在の所属を返す。未登録なら undefined */
  find(): Promise<ProfileOrg | undefined>;
  /** 現在の所属を保存する (未登録なら作成し、登録済みなら置き換える) */
  save(currentOrg: string): Promise<ProfileOrg>;
}
