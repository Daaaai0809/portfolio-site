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
