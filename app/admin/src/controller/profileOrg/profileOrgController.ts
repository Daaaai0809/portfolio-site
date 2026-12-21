import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  IProfileOrgInteractor,
  ProfileOrgFormInput,
  ProfileOrgOutput,
} from "../../usecase/profileOrg";
import { BaseController } from "../baseController";
import { mapOk } from "../response";
import type { ProfileOrgRequest, ProfileOrgResponse } from "./schema";

/** 本文 (JSON: ProfileOrgRequest) を Usecase の入力にする。文字列でなければ空にする */
const toFormInput = (body: unknown): ProfileOrgFormInput => {
  const currentOrg = (body as Partial<Record<keyof ProfileOrgRequest, unknown>> | null)?.currentOrg;
  return { currentOrg: typeof currentOrg === "string" ? currentOrg : "" };
};

/** Usecase の出力を API のレスポンスにする */
const toResponse = (profileOrg: ProfileOrgOutput): ProfileOrgResponse => ({
  currentOrg: profileOrg.currentOrg,
  updatedAt: profileOrg.updatedAt,
});

/** 現在の所属の入り口。admin の Home (SSR) と API のルートから呼び出す */
@injectable()
export class ProfileOrgController extends BaseController {
  constructor(
    @inject(TOKENS.PROFILE_ORG_INTERACTOR) private readonly interactor: IProfileOrgInteractor,
  ) {
    super();
  }

  get(): Promise<Result<ProfileOrgResponse>> {
    return this.valid(async () => mapOk(await this.interactor.get(), toResponse));
  }

  /** body: ProfileOrgRequest */
  update(body: unknown): Promise<Result<ProfileOrgResponse>> {
    return this.valid(async () =>
      mapOk(await this.interactor.update(toFormInput(body)), toResponse),
    );
  }
}
