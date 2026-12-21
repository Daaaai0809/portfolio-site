import { ok, parseInput, profileOrgInputSchema, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { ProfileOrg } from "../../domain/profileOrg/profileOrg";
import type { IProfileOrgRepository } from "../../domain/profileOrg/profileOrgRepository";
import type { ProfileOrgFormInput } from "./input";
import { type ProfileOrgOutput, toOutput } from "./output";

export interface IProfileOrgInteractor {
  /** 現在の所属。未登録なら空 */
  get(): Promise<Result<ProfileOrgOutput>>;
  /** 現在の所属を保存する (未登録なら作成する)。空は未登録と同じ扱い */
  update(input: ProfileOrgFormInput): Promise<Result<ProfileOrgOutput>>;
}

@injectable()
export class ProfileOrgInteractor implements IProfileOrgInteractor {
  constructor(
    @inject(TOKENS.PROFILE_ORG_REPOSITORY) private readonly profileOrgs: IProfileOrgRepository,
  ) {}

  async get(): Promise<Result<ProfileOrgOutput>> {
    const result = await this.profileOrgs.find();
    return result.ok ? ok(toOutput(result.data)) : result;
  }

  async update(input: ProfileOrgFormInput): Promise<Result<ProfileOrgOutput>> {
    // NOTE: 保存先でも同じスキーマで検証されるが、入力の誤りは保存先を呼ばずに返す
    const parsed = parseInput(profileOrgInputSchema, input);
    if (!parsed.ok) return parsed;
    const saved = await this.profileOrgs.save(
      new ProfileOrg({ currentOrg: parsed.data.currentOrg, updatedAt: null }),
    );
    return saved.ok ? ok(toOutput(saved.data)) : saved;
  }
}
