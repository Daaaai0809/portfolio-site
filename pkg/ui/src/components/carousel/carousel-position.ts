/**
 * カルーセルの各要素の位置 (表示位置の番号) を求める
 *
 * 位置は中央 (現在の要素) を 0 として、左を負・右を正で表す (-1 が左の端、1 が右の端に見える要素)。
 * ループするため、要素数で割った余りを中央の前後に振り分ける
 */

/** 移る向き。1: 次へ (要素が左に流れる) / -1: 前へ (要素が右に流れる) */
export type CarouselDirection = 1 | -1;

/**
 * 「current から見た i の位置」を中央の前後に振り分ける
 *
 * 要素数が偶数のときは前後に同じ数ずつ置けず、1 つ余る。余りは移る向きの反対側 (次へ移ったなら左、前へ移ったなら右) に置き、
 * 左に流れ出た要素がすぐ右に回り込まないようにする
 */
export const normalizeOffset = (raw: number, count: number, direction: CarouselDirection) => {
  const min = direction === 1 ? -Math.ceil((count - 1) / 2) : -Math.floor((count - 1) / 2);
  return ((((raw - min) % count) + count) % count) + min;
};

/** current を中央にしたときの各要素の位置 */
export const offsetsFor = (current: number, count: number, direction: CarouselDirection) =>
  Array.from({ length: count }, (_, i) => normalizeOffset(i - current, count, direction));

/** from から to へ移るときの、向き付きの最短の移動量 (前後どちらにも同じ距離なら次へ) */
export const shortestDelta = (from: number, to: number, count: number) => {
  const forward = (((to - from) % count) + count) % count;
  return forward <= count / 2 ? forward : forward - count;
};

export type CarouselMove = {
  /** 移ったあとの各要素の位置 */
  offsets: number[];
  /**
   * 反対側へ回り込む要素の、移る前に置き直す位置 (回り込まない要素は undefined)
   *
   * 回り込む要素は、移る向きの先 (移ったあとの位置から delta だけ先) に一瞬で置き直してから、ほかの要素と一緒に動かす。
   * そのまま動かすと、画面を横切って反対側へ移るのが見えてしまうため
   */
  wrapFrom: (number | undefined)[];
};

/** 今の位置 (prev) から delta だけ移るときの、各要素の移ったあとの位置と回り込み */
export const moveBy = (prev: readonly number[], delta: number): CarouselMove => {
  const count = prev.length;
  const direction: CarouselDirection = delta < 0 ? -1 : 1;
  const offsets = prev.map((offset) => normalizeOffset(offset - delta, count, direction));
  const wrapFrom = prev.map((offset, i) =>
    offsets[i] === offset - delta ? undefined : (offsets[i] ?? 0) + delta,
  );
  return { offsets, wrapFrom };
};
