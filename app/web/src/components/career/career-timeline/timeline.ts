/** 所属開始日 (YYYY-MM-DD) の年 */
export const yearOf = (date: string) => date.slice(0, 4);

/**
 * 経歴の並びに、年の区切りを置くかどうかを付ける
 *
 * 隣り合う経歴の所属開始日の年が異なる (年を跨ぐ) ときは、後ろの経歴の前にその年の区切りを置く。
 * 並び順は渡された順 (経歴の sortOrder) のまま変えない
 *
 * @returns 各経歴と、その前に置く区切りの年 (置かないときは null)
 */
export const withYearDividers = <T extends { startDate: string }>(items: readonly T[]) =>
  items.map((item, index) => {
    const previous = items[index - 1];
    const year = yearOf(item.startDate);
    return {
      item,
      dividerYear: previous !== undefined && yearOf(previous.startDate) !== year ? year : null,
    };
  });
