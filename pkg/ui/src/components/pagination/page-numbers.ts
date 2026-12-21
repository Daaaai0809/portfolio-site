/** 表示するページ番号。"gap" は省略 (…) の位置 */
export type PageNumber = number | "gap";

/**
 * 表示するページ番号を求める (先頭・末尾と、いまのページの前後 siblings 個。間は "gap" で省略する)
 * 範囲外の current は 1〜total に丸める
 */
export const pageNumbers = (current: number, total: number, siblings = 2): PageNumber[] => {
  const last = Math.max(1, total);
  const page = Math.min(Math.max(1, current), last);
  const pages = new Set([1, last]);
  for (let n = page - siblings; n <= page + siblings; n++) {
    if (n >= 1 && n <= last) pages.add(n);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((n, index) => {
    const previous = sorted[index - 1];
    // NOTE: 1 つだけ飛ぶ場合も省略にすると番号が減らないため、2 つ以上離れたときに省略する
    if (previous === undefined || n - previous === 1) return [n];
    return n - previous === 2 ? [previous + 1, n] : ["gap" as const, n];
  });
};

/** 表示中の件数の範囲 (1 始まり)。0 件なら from = to = 0 */
export const pageRange = ({
  page,
  perPage,
  total,
}: {
  page: number;
  perPage: number;
  total: number;
}): { from: number; to: number } =>
  total === 0
    ? { from: 0, to: 0 }
    : { from: (page - 1) * perPage + 1, to: Math.min(page * perPage, total) };
