import { ok, type Result } from "@portfolio/schema";
import type { ProfileOrg as ProfileOrgOutput } from "@portfolio/web/rpc";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import { ProfileOrg } from "../../../domain/profileOrg/profileOrg";
import type { IProfileOrgRepository } from "../../../domain/profileOrg/profileOrgRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

// NOTE: Infra の Output (AdminService の出力)。Infra の外へは出さず、Domain の型に変換して返す
type ProfileOrgRecord = ProfileOrgOutput;

const toProfileOrg = (record: ProfileOrgRecord): ProfileOrg =>
  new ProfileOrg({
    currentOrg: record.currentOrg,
    // NOTE: RPC では Date はそのまま届くが、念のため文字列でも Date にする
    updatedAt: record.updatedAt === null ? null : new Date(record.updatedAt),
  });

const mapResult = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;

/** web Worker の AdminService (RPC) を通して保存する現在の所属 */
@injectable()
export class ProfileOrgRepository implements IProfileOrgRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async find(): Promise<Result<ProfileOrg>> {
    return mapResult(await callAdminService(() => this.web.getProfileOrg()), toProfileOrg);
  }

  async save(profileOrg: ProfileOrg): Promise<Result<ProfileOrg>> {
    const result = await callAdminService(() =>
      this.web.updateProfileOrg({ currentOrg: profileOrg.currentOrg }),
    );
    return mapResult(result, toProfileOrg);
  }
}
