/** スクロール入力の向き */
export type ScrollDirection = "up" | "down";

/** 自動スクロールの判定に使う、今のスクロール位置と各セクションの位置 (px、ページの先頭から) */
export type HomeScrollLayout = {
  /** 今のスクロール位置 */
  scrollY: number;
  /** 画面の高さ */
  viewportHeight: number;
  /** プロフィールセクションの最上部 */
  profileTop: number;
  /** プロフィールセクションの下端 */
  profileBottom: number;
  /** プロフィールの次のセクション (About) の最上部 */
  nextTop: number;
};

/** 次のセクションの最上部にいるとみなす誤差 (px)。端数のスクロール位置でも判定できるようにする */
export const AT_TOP_TOLERANCE = 2;

/**
 * Home のスクロール入力に対して、自動スクロールする行き先 (スクロール位置) を決める
 *
 * - プロフィールの下端が画面に入っている (次のセクションの最上部より上にいる) ときに下方向 → 次のセクションの最上部へ
 * - 次のセクションの最上部にいるときに上方向 → プロフィールの最後の 1 画面へ (プロフィールが画面に収まるなら、プロフィールの最上部)
 * - それ以外は自動スクロールしない (通常どおりスクロールする)
 *
 * NOTE: 画面が低い・文字を大きくしているなどで、プロフィールが画面より高いことがある。
 *       そのときはプロフィールを最後まで通常どおりスクロールできるようにし、残りを飛ばさない
 *
 * @returns 自動スクロールする先のスクロール位置。自動スクロールしないときは undefined
 */
export const decideHomeScroll = (
  { scrollY, viewportHeight, profileTop, profileBottom, nextTop }: HomeScrollLayout,
  direction: ScrollDirection,
): number | undefined => {
  if (
    direction === "down" &&
    scrollY < nextTop - AT_TOP_TOLERANCE &&
    scrollY + viewportHeight >= profileBottom - AT_TOP_TOLERANCE
  ) {
    return nextTop;
  }
  if (direction === "up" && Math.abs(scrollY - nextTop) <= AT_TOP_TOLERANCE) {
    return Math.max(profileTop, profileBottom - viewportHeight);
  }
  return undefined;
};

/**
 * スワイプとみなす移動量 (px)
 *
 * NOTE: ブラウザが自前のスクロールを始めると、その後の touchmove は止められない (cancelable でなくなる)。
 *       ブラウザがスクロールを始める前 (タッチの遊びの範囲内) に向きを決められるよう、小さめにする
 */
export const SWIPE_THRESHOLD = 4;

/**
 * タッチの移動からスワイプの向きを決める
 *
 * @returns 縦方向なら up / down (指を上に動かすと down)、横方向なら horizontal、移動が小さいうちは undefined
 */
export const swipeDirection = (
  start: { x: number; y: number },
  current: { x: number; y: number },
  threshold = SWIPE_THRESHOLD,
): ScrollDirection | "horizontal" | undefined => {
  const dx = start.x - current.x;
  const dy = start.y - current.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return "horizontal";
  return dy > 0 ? "down" : "up";
};

/** 下方向のスクロールになるキー (Space は Shift なし) */
const downKeys = new Set(["ArrowDown", "PageDown", " "]);
/** 上方向のスクロールになるキー (Shift + Space を含む) */
const upKeys = new Set(["ArrowUp", "PageUp"]);

/** キーの入力をスクロールの向きにする。スクロールに関係ないキーは undefined */
export const keyToDirection = (
  key: string,
  modifiers: { shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean },
): ScrollDirection | undefined => {
  if (modifiers.altKey || modifiers.ctrlKey || modifiers.metaKey) return undefined;
  if (key === " ") return modifiers.shiftKey ? "up" : "down";
  if (downKeys.has(key)) return "down";
  if (upKeys.has(key)) return "up";
  return undefined;
};
