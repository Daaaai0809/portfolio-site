import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { HealthOutput, IHealthInteractor } from "../../usecase/health/healthInteractor";
import { type Audience, BaseController, type Permissions } from "../baseController";

type HealthMethod = "check";

/** 疎通確認は admin (AdminService) からのみ呼び出せる */
const PERMISSIONS: Permissions<HealthMethod> = {
  check: ["admin"],
};

/** 疎通確認の入り口。AdminService (RPC) の ping から呼び出す */
@injectable()
export class HealthController extends BaseController<HealthMethod> {
  constructor(
    @inject(TOKENS.HEALTH_INTERACTOR) private readonly interactor: IHealthInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  check(): Promise<Result<HealthOutput>> {
    return this.valid("check", () => this.interactor.check());
  }
}
