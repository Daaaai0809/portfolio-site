/** web Worker (AdminService) の疎通確認の結果 */
export type HealthStatus = {
  message: "pong";
  /** web の DB へのクエリが成功したか */
  db: boolean;
  /** web が応答した日時 (ISO 8601) */
  at: string;
};
