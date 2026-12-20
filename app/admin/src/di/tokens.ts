// NOTE: inversify のトークン (サービス識別子)。名前は全大文字の snake case にする
export const TOKENS = {
  /** web Worker の AdminService (Service Binding) */
  PORTFOLIO_WEB: Symbol.for("PORTFOLIO_WEB"),
  CAREER_REPOSITORY: Symbol.for("CAREER_REPOSITORY"),
  STORAGE: Symbol.for("STORAGE"),
  CAREER_INTERACTOR: Symbol.for("CAREER_INTERACTOR"),
  CAREER_CONTROLLER: Symbol.for("CAREER_CONTROLLER"),
  TAG_REPOSITORY: Symbol.for("TAG_REPOSITORY"),
  TAG_INTERACTOR: Symbol.for("TAG_INTERACTOR"),
  TAG_CONTROLLER: Symbol.for("TAG_CONTROLLER"),
  BLOG_REPOSITORY: Symbol.for("BLOG_REPOSITORY"),
  LINK_CARD_REPOSITORY: Symbol.for("LINK_CARD_REPOSITORY"),
  BLOG_INTERACTOR: Symbol.for("BLOG_INTERACTOR"),
  BLOG_CONTROLLER: Symbol.for("BLOG_CONTROLLER"),
  HEALTH_REPOSITORY: Symbol.for("HEALTH_REPOSITORY"),
  HEALTH_INTERACTOR: Symbol.for("HEALTH_INTERACTOR"),
  HEALTH_CONTROLLER: Symbol.for("HEALTH_CONTROLLER"),
  /** Cloudflare Access の検証の設定 (worker.vars から読む) */
  ACCESS_CONFIG: Symbol.for("ACCESS_CONFIG"),
  /** 管理画面を使ってよいアカウントのログイン名 */
  ALLOWED_LOGIN: Symbol.for("ALLOWED_LOGIN"),
  AUTHENTICATOR: Symbol.for("AUTHENTICATOR"),
  AUTH_INTERACTOR: Symbol.for("AUTH_INTERACTOR"),
  AUTH_CONTROLLER: Symbol.for("AUTH_CONTROLLER"),
} as const;
