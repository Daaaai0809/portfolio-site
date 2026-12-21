import { ok, parseInput, profileOrgInputSchema, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IProfileOrgRepository } from "../../domain/profileOrg/profileOrgRepository";
import type { ProfileOrgUpdateInput } from "./input";
import { emptyOutput, type ProfileOrgOutput, toOutput } from "./output";

export interface IProfileOrgInteractor {
  /** 現在の所属。公開サイト (Home の About) と admin の Home で使う。未登録なら空を返す */
  get(): Promise<Result<ProfileOrgOutput>>;
  /** 現在の所属を保存する (未登録なら作成する)。空は未登録と同じ扱い */
  update(input: ProfileOrgUpdateInput): Promise<Result<ProfileOrgOutput>>;
}

@injectable()
export class ProfileOrgInteractor implements IProfileOrgInteractor {
  constructor(
    @inject(TOKENS.PROFILE_ORG_REPOSITORY) private readonly profileOrgs: IProfileOrgRepository,
  ) {}

  async get(): Promise<Result<ProfileOrgOutput>> {
    const profileOrg = await this.profileOrgs.find();
    return ok(profileOrg ? toOutput(profileOrg) : emptyOutput());
  }

  async update(input: ProfileOrgUpdateInput): Promise<Result<ProfileOrgOutput>> {
    const parsed = parseInput(profileOrgInputSchema, input);
    if (!parsed.ok) return parsed;
    const saved = await this.profileOrgs.save(parsed.data.currentOrg);
    return ok(toOutput(saved));
  }
}
