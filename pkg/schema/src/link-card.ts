import { z } from "zod";

/** 1 回に取得できるリンクカード (OGP) の最大件数 */
export const MAX_LINK_CARDS = 20;

/** リンクカードにする URL (http / https のみ) */
export const linkCardUrlSchema = z.url({ protocol: /^https?$/ });

/** リンクカード (OGP) を取得する URL の一覧 */
export const linkCardUrlsSchema = z.array(linkCardUrlSchema).max(MAX_LINK_CARDS);

/**
 * リンクカードに表示する情報 (OGP)
 *
 * 取得できなかった項目は省略する。表示側 (@portfolio/ui の LinkCard) が URL / ホスト名等で代替する
 */
export type LinkCardData = {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
};

/** URL ごとのリンクカードの情報 */
export type LinkCards = Readonly<Record<string, LinkCardData>>;
