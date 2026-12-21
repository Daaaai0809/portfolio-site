import { linkCardUrlsSchema, ok, parseInput, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { LinkCard } from "../../domain/linkCard/linkCard";
import type { ILinkCardRepository } from "../../domain/linkCard/linkCardRepository";
import type { LinkCardUrlsInput } from "./input";
import { type LinkCardsOutput, toOutput } from "./output";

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
