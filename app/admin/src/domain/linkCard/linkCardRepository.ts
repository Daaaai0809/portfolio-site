import type { LinkCards, Result } from "@portfolio/schema";

/** Markdown のリンクカード (URL だけの行) の OGP */
export interface ILinkCardRepository {
  /** URL ごとの OGP を返す。取得できなかった URL は含めない */
  findByUrls(urls: string[]): Promise<Result<LinkCards>>;
}
