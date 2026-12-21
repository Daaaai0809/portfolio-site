import { type LinkCards, MAX_LINK_CARDS, type Result } from "@portfolio/schema";

/** URL の一覧を、リンクカードの 1 回の取得の上限 (MAX_LINK_CARDS) ごとに分ける */
export const chunkLinkCardUrls = (urls: readonly string[]): string[][] =>
  Array.from({ length: Math.ceil(urls.length / MAX_LINK_CARDS) }, (_, i) =>
    urls.slice(i * MAX_LINK_CARDS, (i + 1) * MAX_LINK_CARDS),
  );

/**
 * リンクカードの OGP を、1 回の取得の上限ごとに分けて取得し、まとめて返す
 *
 * NOTE: 上限を超える数の URL を 1 回で渡すと、全体が入力エラーになり、どのカードも OGP が付かない。
 *       取得できなかった分は含めない (その URL は URL / ホスト名だけのリンクカードで表示する)
 */
export const getLinkCardsInChunks = async (
  getLinkCards: (urls: string[]) => Promise<Result<LinkCards>>,
  urls: readonly string[],
): Promise<LinkCards> => {
  const results = await Promise.all(chunkLinkCardUrls(urls).map((chunk) => getLinkCards(chunk)));
  return Object.assign({}, ...results.map((result) => (result.ok ? result.data : {})));
};
