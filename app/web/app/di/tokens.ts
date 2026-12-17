// NOTE: inversify のトークン (サービス識別子)。名前は全大文字の snake case にする
export const TOKENS = {
  /** Drizzle のクライアント (D1) */
  DATABASE: Symbol.for("DATABASE"),
  /** 画像を保存する R2 のバケット */
  IMAGE_BUCKET: Symbol.for("IMAGE_BUCKET"),
  /** 画像の配信 URL のベース (R2 のカスタムドメイン) */
  ASSETS_BASE_URL: Symbol.for("ASSETS_BASE_URL"),
  CAREER_REPOSITORY: Symbol.for("CAREER_REPOSITORY"),
  IMAGE_STORAGE: Symbol.for("IMAGE_STORAGE"),
  CAREER_INTERACTOR: Symbol.for("CAREER_INTERACTOR"),
  CAREER_CONTROLLER: Symbol.for("CAREER_CONTROLLER"),
} as const;
