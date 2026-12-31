/**
 * web Worker の binding
 * NOTE: admin も AdminService の型を参照するために web のファイルを型チェックする。
 * admin のグローバルな Env には DB / BUCKET がないため、web のコードはグローバルな Env ではなくこの型を使う
 */
export type WebBindings = {
  DB: D1Database;
  BUCKET: R2Bucket;
  /** R2 のカスタムドメイン (CDN) のベース URL。画像の配信 URL はこれとオブジェクトキーを結合して生成する */
  ASSETS_BASE_URL: string;
  /** Workers AI (ブログの要約の生成) */
  AI: Ai;
  /** Workers AI を呼び出すときに介する AI Gateway の ID */
  AI_GATEWAY_ID: string;
};
