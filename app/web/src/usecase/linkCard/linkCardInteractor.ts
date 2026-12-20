import {
  type LinkCardData,
  type LinkCards,
  linkCardUrlsSchema,
  ok,
  parseInput,
  type Result,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { LinkCard } from "../../domain/linkCard/linkCard";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";

// ---- Input / Output (Controller から参照する) ----

/** リンクカードを取得する URL の一覧 (Markdown の「URL だけの行」の URL。@portfolio/markdown の extractLinkCardUrls) */
export type LinkCardUrlsInput = string[];

/** URL ごとのリンクカード */
export type LinkCardsOutput = LinkCards;

export interface ILinkCardInteractor {
  /**
   * URL ごとのリンクカード (OGP) を返す。重複した URL は 1 回だけ取得する
   * 取得できなかった URL は { url, favicon: null } だけを返す (URL だけのカードとして表示する)
   */
  getLinkCards(urls: LinkCardUrlsInput): Promise<Result<LinkCardsOutput>>;
}

@injectable()
export class LinkCardInteractor implements ILinkCardInteractor {
  constructor(
    @inject(TOKENS.LINK_CARD_REPOSITORY) private readonly linkCards: ILinkCardRepository,
  ) {}

  async getLinkCards(urls: LinkCardUrlsInput): Promise<Result<LinkCardsOutput>> {
    const parsed = parseInput(linkCardUrlsSchema, urls);
    if (!parsed.ok) return parsed;
    const unique = [...new Set(parsed.data)];
    const entries = await Promise.all(
      unique.map(async (url) => {
        const card = (await this.linkCards.findByUrl(url)) ?? LinkCard.urlOnly(url);
        return [url, toOutput(card)] as const;
      }),
    );
    return ok(Object.fromEntries(entries));
  }
}

/** リンクカードを Output (プレーンなオブジェクト) にする。取得できなかった項目は省略する */
const toOutput = (card: LinkCard): LinkCardData => {
  const data: LinkCardData = { url: card.url };
  if (card.title !== undefined) data.title = card.title;
  if (card.description !== undefined) data.description = card.description;
  if (card.image !== undefined) data.image = card.image;
  if (card.siteName !== undefined) data.siteName = card.siteName;
  data.favicon = card.favicon;
  return data;
};
