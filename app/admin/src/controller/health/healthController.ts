import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { HealthOutput, IHealthInteractor } from "../../usecase/health/healthInteractor";
import { BaseController } from "../baseController";

/** web Worker との疎通確認の入り口。ホームのページ (SSR) から呼び出す */
@injectable()
export class HealthController extends BaseController {
  constructor(@inject(TOKENS.HEALTH_INTERACTOR) private readonly interactor: IHealthInteractor) {
    super();
  }

  check(): Promise<Result<HealthOutput>> {
    return this.valid(() => this.interactor.check());
  }
}
