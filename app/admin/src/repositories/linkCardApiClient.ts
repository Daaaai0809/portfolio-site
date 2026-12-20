import type { LinkCards, Result } from "@portfolio/schema";

/** Markdown のプレビューに表示するリンクカードの OGP の取得先 (ブログ・Product の api client が実装する) */
export interface ILinkCardApiClient {
  linkCards(urls: string[]): Promise<Result<LinkCards>>;
}
