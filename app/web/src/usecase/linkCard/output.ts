import type { LinkCardData, LinkCards } from "@portfolio/schema";
import type { LinkCard } from "../../domain/linkCard/linkCard";

/** URL ごとのリンクカード */
export type LinkCardsOutput = LinkCards;

/** リンクカードを Output (プレーンなオブジェクト) にする。取得できなかった項目は省略する */
export const toOutput = (card: LinkCard): LinkCardData => {
  const data: LinkCardData = { url: card.url };
  if (card.title !== undefined) data.title = card.title;
  if (card.description !== undefined) data.description = card.description;
  if (card.image !== undefined) data.image = card.image;
  if (card.siteName !== undefined) data.siteName = card.siteName;
  data.favicon = card.favicon;
  return data;
};
