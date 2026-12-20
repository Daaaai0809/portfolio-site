// NOTE: inversify のトークン (サービス識別子)。名前は全大文字の snake case にする
export const TOKENS = {
  /** Controller の呼び出し元 (public / admin) */
  AUDIENCE: Symbol.for("AUDIENCE"),
  /** Drizzle のクライアント (D1) */
  DATABASE: Symbol.for("DATABASE"),
  /** ファイル (画像・動画などのメディア) を保存する R2 のバケット */
  STORAGE_BUCKET: Symbol.for("STORAGE_BUCKET"),
  /** ファイルの配信 URL のベース (R2 のカスタムドメイン) */
  ASSETS_BASE_URL: Symbol.for("ASSETS_BASE_URL"),
  CAREER_REPOSITORY: Symbol.for("CAREER_REPOSITORY"),
  STORAGE: Symbol.for("STORAGE"),
  CAREER_INTERACTOR: Symbol.for("CAREER_INTERACTOR"),
  CAREER_CONTROLLER: Symbol.for("CAREER_CONTROLLER"),
  TAG_REPOSITORY: Symbol.for("TAG_REPOSITORY"),
  TAG_INTERACTOR: Symbol.for("TAG_INTERACTOR"),
  TAG_CONTROLLER: Symbol.for("TAG_CONTROLLER"),
  BLOG_REPOSITORY: Symbol.for("BLOG_REPOSITORY"),
  BLOG_INTERACTOR: Symbol.for("BLOG_INTERACTOR"),
  BLOG_CONTROLLER: Symbol.for("BLOG_CONTROLLER"),
  MEDIA_INTERACTOR: Symbol.for("MEDIA_INTERACTOR"),
  MEDIA_CONTROLLER: Symbol.for("MEDIA_CONTROLLER"),
  HEALTH_REPOSITORY: Symbol.for("HEALTH_REPOSITORY"),
  HEALTH_INTERACTOR: Symbol.for("HEALTH_INTERACTOR"),
  HEALTH_CONTROLLER: Symbol.for("HEALTH_CONTROLLER"),
  LINK_CARD_REPOSITORY: Symbol.for("LINK_CARD_REPOSITORY"),
  LINK_CARD_INTERACTOR: Symbol.for("LINK_CARD_INTERACTOR"),
  LINK_CARD_CONTROLLER: Symbol.for("LINK_CARD_CONTROLLER"),
  OG_IMAGE_RENDERER: Symbol.for("OG_IMAGE_RENDERER"),
  OG_IMAGE_CACHE: Symbol.for("OG_IMAGE_CACHE"),
  OG_IMAGE_INTERACTOR: Symbol.for("OG_IMAGE_INTERACTOR"),
  OG_IMAGE_CONTROLLER: Symbol.for("OG_IMAGE_CONTROLLER"),
} as const;
