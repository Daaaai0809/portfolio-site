import { ok, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IHealthRepository } from "../../domain/health/healthRepository";

// ---- Input / Output (Controller から参照する) ----

/** 疎通確認の結果 */
export type HealthOutput = {
  message: "pong";
  /** DB へのクエリが成功したか */
  db: boolean;
  /** 応答した日時 (ISO 8601) */
  at: string;
};

export interface IHealthInteractor {
  /** 疎通確認。DB に問い合わせて応答する (DB が応答しなければ例外になり、Controller で INTERNAL_ERROR になる) */
  check(): Promise<Result<HealthOutput>>;
}

@injectable()
export class HealthInteractor implements IHealthInteractor {
  constructor(@inject(TOKENS.HEALTH_REPOSITORY) private readonly health: IHealthRepository) {}

  async check(): Promise<Result<HealthOutput>> {
    await this.health.ping();
    return ok({ message: "pong", db: true, at: new Date().toISOString() });
  }
}
