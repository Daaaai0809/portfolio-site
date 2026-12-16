import { keyframes, style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

const fadeIn = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

const anchorSupported = "(anchor-name: --a)";

/**
 * 吹き出し (popover)
 *
 * anchor positioning でボタンの近くに出す (入りきらないときは反対側に出す)。
 * 対応していないブラウザでは lib/anchor-fallback.ts で位置を計算する
 */
export const panel = recipe({
  base: {
    // NOTE: popover の UA スタイル (画面中央に出す inset: 0 / margin: auto) を打ち消す
    inset: "auto",
    margin: 0,
    maxWidth: "min(20rem, calc(100vw - 2rem))",
    padding: space(4),
    border: `1px solid ${vars.color.border}`,
    borderRadius: vars.radius.md,
    backgroundColor: vars.color.background,
    color: vars.color.foreground,
    boxShadow: vars.shadow.md,
    fontSize: vars.fontSize.sm,
    lineHeight: vars.lineHeight.normal,
    selectors: {
      "&:popover-open": { animation: `${fadeIn} 120ms ease-out` },
    },
    "@supports": {
      [anchorSupported]: {
        positionTryFallbacks: "flip-block, flip-inline, flip-block flip-inline",
      },
    },
    "@media": {
      "(prefers-reduced-motion: reduce)": {
        selectors: { "&:popover-open": { animation: "none" } },
      },
    },
  },
  variants: {
    placement: {
      bottom: {
        "@supports": { [anchorSupported]: { positionArea: "block-end", marginBlock: space(2) } },
      },
      top: {
        "@supports": { [anchorSupported]: { positionArea: "block-start", marginBlock: space(2) } },
      },
      left: {
        "@supports": {
          [anchorSupported]: { positionArea: "inline-start", marginInline: space(2) },
        },
      },
      right: {
        "@supports": {
          [anchorSupported]: { positionArea: "inline-end", marginInline: space(2) },
        },
      },
    },
  },
  defaultVariants: { placement: "bottom" },
});

export const title = style({
  marginBottom: space(1.5),
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.bold,
});

/** 補足情報のアイコン (i) のボタン */
export const infoTrigger = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: space(6),
  height: space(6),
  verticalAlign: "middle",
  borderRadius: vars.radius.full,
  color: vars.color.muted,
  cursor: "pointer",
  selectors: {
    "&:hover, &[aria-expanded='true']": {
      backgroundColor: vars.color.surfaceHover,
      color: vars.color.foreground,
    },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});
