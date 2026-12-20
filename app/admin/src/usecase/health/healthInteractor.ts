import { ok, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IHealthRepository } from "../../domain/health/healthRepository";
import type { HealthOutput } from "./output";

export interface IHealthInteractor {
  /** web Worker (AdminService) との疎通確認 */
  check(): Promise<Result<HealthOutput>>;
}

@injectable()
export class HealthInteractor implements IHealthInteractor {
  constructor(@inject(TOKENS.HEALTH_REPOSITORY) private readonly health: IHealthRepository) {}

  async check(): Promise<Result<HealthOutput>> {
    const result = await this.health.check();
    if (!result.ok) return result;
    const { message, db, at } = result.data;
    return ok({ message, db, at });
  }
}
