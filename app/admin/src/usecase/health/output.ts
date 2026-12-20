/** 疎通確認の結果 (ページから表示するプレーンなオブジェクト) */
export type HealthOutput = {
  message: "pong";
  /** web の DB へのクエリが成功したか */
  db: boolean;
  /** web が応答した日時 (ISO 8601) */
  at: string;
};
