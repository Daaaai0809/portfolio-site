// NOTE: inversify のトークン (サービス識別子)。名前は全大文字の snake case にする
export const TOKENS = {
  /** Controller の呼び出し元 */
  AUDIENCE: Symbol.for("AUDIENCE"),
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
} as const;
