/**
 * anchor positioning に対応していないブラウザ向けに、popover をボタン (anchor) の近くに置く
 *
 * 対応しているブラウザでは CSS (position-anchor / position-area) に任せ、何もしない
 */

/** ボタンに対してどこに出すか */
export type AnchorPlacement = "bottom-start" | "bottom-end" | "bottom" | "top" | "left" | "right";

const GAP = 8;
const MARGIN = 4;

export const supportsAnchor = () =>
  typeof CSS !== "undefined" && CSS.supports("anchor-name", "--a");

const place = (anchor: HTMLElement, panel: HTMLElement, placement: AnchorPlacement) => {
  const rect = anchor.getBoundingClientRect();
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  let top: number;
  let left: number;

  if (placement === "left" || placement === "right") {
    // NOTE: 指定した側に入りきらないときは反対側に出す
    const right = rect.right + GAP;
    const leftSide = rect.left - width - GAP;
    left =
      placement === "right"
        ? right + width > viewportWidth - MARGIN
          ? leftSide
          : right
        : leftSide < MARGIN
          ? right
          : leftSide;
    top = rect.top + rect.height / 2 - height / 2;
  } else {
    const below = rect.bottom + GAP;
    const above = rect.top - height - GAP;
    top =
      placement === "top"
        ? above < MARGIN
          ? below
          : above
        : below + height > viewportHeight - MARGIN
          ? above
          : below;
    left =
      placement === "bottom-start"
        ? rect.left
        : placement === "bottom-end"
          ? rect.right - width
          : rect.left + rect.width / 2 - width / 2;
  }

  // NOTE: 画面の端からはみ出さないよう、余白を残して収める
  panel.style.left = `${Math.max(MARGIN, Math.min(left, viewportWidth - width - MARGIN))}px`;
  panel.style.top = `${Math.max(MARGIN, Math.min(top, viewportHeight - height - MARGIN))}px`;
  panel.style.margin = "0";
};

/**
 * popover を開いたときに呼ぶ。anchor positioning がないときは位置を計算し、開いている間のスクロール・リサイズに追従させる
 *
 * @returns 追従を止める関数 (閉じたとき・アンマウント時に呼ぶ)。anchor positioning があるときは undefined
 */
export const followAnchor = (
  anchor: HTMLElement,
  panel: HTMLElement,
  placement: AnchorPlacement,
): (() => void) | undefined => {
  if (supportsAnchor()) return undefined;
  const update = () => place(anchor, panel, placement);
  update();
  window.addEventListener("scroll", update, { capture: true, passive: true });
  window.addEventListener("resize", update, { passive: true });
  return () => {
    window.removeEventListener("scroll", update, { capture: true });
    window.removeEventListener("resize", update);
  };
};
