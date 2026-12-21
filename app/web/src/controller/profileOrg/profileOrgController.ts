import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  IProfileOrgInteractor,
  ProfileOrgOutput,
  ProfileOrgUpdateInput,
} from "../../usecase/profileOrg";
import { type Audience, BaseController, type Permissions } from "../baseController";

type ProfileOrgMethod = "get" | "update";

/** 公開サイトは取得のみ。更新は admin (AdminService) からのみ呼び出せる */
const PERMISSIONS: Permissions<ProfileOrgMethod> = {
  get: ["public", "admin"],
  update: ["admin"],
};

/** 現在の所属の入り口。公開サイト (Home) と AdminService (RPC) から呼び出す */
@injectable()
export class ProfileOrgController extends BaseController<ProfileOrgMethod> {
  constructor(
    @inject(TOKENS.PROFILE_ORG_INTERACTOR) private readonly interactor: IProfileOrgInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  get(): Promise<Result<ProfileOrgOutput>> {
    return this.valid("get", () => this.interactor.get());
  }

  update(input: ProfileOrgUpdateInput): Promise<Result<ProfileOrgOutput>> {
    return this.valid("update", () => this.interactor.update(input));
  }
}
