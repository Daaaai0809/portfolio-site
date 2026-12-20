import { sql } from "drizzle-orm";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { IHealthRepository } from "../../../domain/health/healthRepository";
import type { Database } from "../db";

/** D1 への疎通確認 */
@injectable()
export class HealthRepository implements IHealthRepository {
  constructor(@inject(TOKENS.DATABASE) private readonly db: Database) {}

  async ping(): Promise<void> {
    await this.db.run(sql`select 1`);
  }
}
