import { ok, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IHealthRepository } from "../../domain/health/healthRepository";

// ---- Input / Output (Controller から参照する) ----

/** 疎通確認の結果 (ページから表示するプレーンなオブジェクト) */
export type HealthOutput = {
  message: "pong";
  /** web の DB へのクエリが成功したか */
  db: boolean;
  /** web が応答した日時 (ISO 8601) */
  at: string;
};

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
