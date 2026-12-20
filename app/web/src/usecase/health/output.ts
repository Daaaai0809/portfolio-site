/** 疎通確認の結果 */
export type HealthOutput = {
  message: "pong";
  /** DB へのクエリが成功したか */
  db: boolean;
  /** 応答した日時 (ISO 8601) */
  at: string;
};
