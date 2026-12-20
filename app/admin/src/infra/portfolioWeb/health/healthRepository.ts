import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { HealthStatus } from "../../../domain/health/health";
import type { IHealthRepository } from "../../../domain/health/healthRepository";
import { type AdminServiceStub, callAdminService } from "../adminService";

/** web Worker の AdminService (RPC) の ping (web の D1 への接続も確認する) */
@injectable()
export class HealthRepository implements IHealthRepository {
  constructor(@inject(TOKENS.PORTFOLIO_WEB) private readonly web: AdminServiceStub) {}

  async check(): Promise<Result<HealthStatus>> {
    return callAdminService(() => this.web.ping());
  }
}
