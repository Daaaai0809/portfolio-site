/** ページ番号の並び。"gap" は省略 (…) の位置 */
export type PageNumberItem = number | "gap";

/**
 * 表示するページ番号を求める (先頭・末尾・いまのページの前後 siblings 個。間は "gap" で省略する)
 *
 * 省略するページが 1 つだけのときは、"…" より短く済むためそのページ番号を出す
 */
export const pageNumbers = (
  current: number,
  totalPages: number,
  siblings = 2,
): PageNumberItem[] => {
  if (totalPages < 1) return [];
  const pages = new Set([1, totalPages]);
  // NOTE: 範囲外のページ (URL で指定した大きな値など) でも回数が増えないよう、ループの範囲を有効なページに絞る
  const from = Math.max(1, current - siblings);
  const to = Math.min(totalPages, current + siblings);
  for (let page = from; page <= to; page++) pages.add(page);
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((page, index): PageNumberItem[] => {
    const previous = sorted[index - 1];
    if (previous === undefined || page - previous === 1) return [page];
    return page - previous === 2 ? [previous + 1, page] : ["gap", page];
  });
};

/** 「N 件中 a–b 件」の a と b (0 件なら 0–0) */
export const pageRange = (page: number, perPage: number, total: number) => ({
  from: total === 0 ? 0 : Math.min((page - 1) * perPage + 1, total),
  to: Math.min(page * perPage, total),
});

/**
 * ページ番号のリンクを出すか
 *
 * 2 ページ以上あるとき、またはいまのページが範囲外のとき (件数が減ったあとにブックマークした後ろのページを開いたなど) に出す。
 * 範囲外のときも、残っているページへ戻れるようにする
 */
export const showsPageLinks = (page: number, totalPages: number): boolean =>
  totalPages > 1 || page > totalPages;
