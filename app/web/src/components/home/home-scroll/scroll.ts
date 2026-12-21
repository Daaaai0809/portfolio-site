/** スクロール入力の向き */
export type ScrollDirection = "up" | "down";

/** 自動スクロールの行き先 */
export type HomeScrollTarget = "career" | "profile";

/** 経歴の最上部にいるとみなす誤差 (px)。端数のスクロール位置でも判定できるようにする */
export const AT_TOP_TOLERANCE = 2;

/**
 * Home のスクロール入力に対して、自動スクロールする行き先を決める
 *
 * - プロフィールが表示されている (経歴の最上部より上にいる) ときに下方向 → 経歴の最上部へ
 * - 経歴の最上部にいるときに上方向 → プロフィールの最上部へ
 * - それ以外は自動スクロールしない (通常どおりスクロールする)
 *
 * @param scrollY 今のスクロール位置
 * @param careerTop 経歴セクションの最上部のスクロール位置
 */
export const decideHomeScroll = (
  scrollY: number,
  careerTop: number,
  direction: ScrollDirection,
): HomeScrollTarget | undefined => {
  if (direction === "down" && scrollY < careerTop - AT_TOP_TOLERANCE) return "career";
  if (direction === "up" && Math.abs(scrollY - careerTop) <= AT_TOP_TOLERANCE) return "profile";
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
