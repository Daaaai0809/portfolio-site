import type { Result } from "@portfolio/schema";
import type { HealthStatus } from "./health";

/** データの操作先 (web Worker) の疎通確認 */
export interface IHealthRepository {
  /** 疎通確認。接続できなければ INTERNAL_ERROR */
  check(): Promise<Result<HealthStatus>>;
}
