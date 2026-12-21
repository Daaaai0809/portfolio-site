import type { Result } from "@portfolio/schema";
import type { ProfileOrg } from "./profileOrg";

/**
 * 現在の所属の永続化 (1 件だけ持つ)
 * NOTE: 保存先での検証 (入力の誤り) の結果を Usecase に伝えるため、Result で返す
 */
export interface IProfileOrgRepository {
  /** 現在の所属を返す。未登録なら空の所属を返す */
  find(): Promise<Result<ProfileOrg>>;
  /** 現在の所属を保存する (未登録なら作成する) */
  save(profileOrg: ProfileOrg): Promise<Result<ProfileOrg>>;
}
