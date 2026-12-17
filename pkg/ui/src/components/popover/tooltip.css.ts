import { style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

/** ボタン等と吹き出しを包む枠 */
export const root = style({
  position: "relative",
  display: "inline-flex",
});

/**
 * ツールチップの吹き出し
 *
 * 枠にマウスを乗せる (吹き出しの上も含む)、または中の要素にキーボードでフォーカスすると表示する。
 * Esc で消した (data-dismissed) ときは、マウスが離れる・フォーカスが外れるまで出さない
 */
export const tip = recipe({
  base: {
    position: "absolute",
    left: "50%",
    zIndex: 10,
    width: "max-content",
    maxWidth: "16rem",
    paddingInline: space(2),
    paddingBlock: space(1),
    borderRadius: vars.radius.sm,
    // NOTE: 本文と反対の色 (ライトでは暗い吹き出し、ダークでは明るい吹き出し) にする
    backgroundColor: vars.color.foreground,
    color: vars.color.background,
    fontSize: vars.fontSize.xs,
    lineHeight: vars.lineHeight.normal,
    textAlign: "center",
    pointerEvents: "none",
    opacity: 0,
    visibility: "hidden",
    // NOTE: 隠すときはすぐ、出すときは少し待つ (マウスが通り過ぎただけで出さない)
    transition: "opacity 100ms ease-out, visibility 0s linear 100ms",
    selectors: {
      [`${root}:is(:hover, :has(:focus-visible)):not([data-dismissed]) > &`]: {
        opacity: 1,
        visibility: "visible",
        pointerEvents: "auto",
        transition: "opacity 120ms ease-out 300ms, visibility 0s linear 300ms",
      },
      // NOTE: 吹き出しとボタンの間の隙間を埋め、吹き出しの上にマウスを移しても消えないようにする
      "&::before": {
        content: '""',
        position: "absolute",
        insetInline: 0,
        height: space(2),
      },
    },
    "@media": {
      "(prefers-reduced-motion: reduce)": { transition: "none" },
    },
  },
  variants: {
    placement: {
      top: {
        bottom: `calc(100% + ${space(2)})`,
        transform: "translateX(-50%)",
        selectors: { "&::before": { top: "100%" } },
      },
      bottom: {
        top: `calc(100% + ${space(2)})`,
        transform: "translateX(-50%)",
        selectors: { "&::before": { bottom: "100%" } },
      },
    },
  },
  defaultVariants: { placement: "top" },
});
