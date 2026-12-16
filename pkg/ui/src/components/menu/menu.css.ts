import { keyframes, style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

const fadeIn = keyframes({
  from: { opacity: 0, transform: "translateY(-4px)" },
  to: { opacity: 1, transform: "none" },
});

/**
 * メニューの一覧 (popover)
 *
 * anchor positioning でボタンの下に揃えて出す (入りきらないときは上 / 反対側の端に揃えて出す)。
 * 対応していないブラウザでは menu.tsx で位置を計算して top / left を付ける
 */
export const panel = recipe({
  base: {
    // NOTE: popover の UA スタイル (画面中央に出す inset: 0 / margin: auto) を打ち消す
    inset: "auto",
    margin: 0,
    marginBlock: space(1),
    minWidth: "10rem",
    maxHeight: "20rem",
    overflowY: "auto",
    overscrollBehavior: "contain",
    padding: space(1),
    border: `1px solid ${vars.color.border}`,
    borderRadius: vars.radius.md,
    backgroundColor: vars.color.background,
    color: vars.color.foreground,
    boxShadow: vars.shadow.md,
    selectors: {
      "&:popover-open": { animation: `${fadeIn} 120ms ease-out` },
    },
    "@supports": {
      "(anchor-name: --a)": {
        // NOTE: 入りきらないときは上下 → 左右 → 上下左右の順に反転させ、画面の端・角でもはみ出さないようにする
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
    align: {
      // ボタンの左端に揃える
      start: {
        "@supports": { "(anchor-name: --a)": { positionArea: "block-end span-inline-end" } },
      },
      // ボタンの右端に揃える (一覧の行末のメニュー等)
      end: {
        "@supports": { "(anchor-name: --a)": { positionArea: "block-end span-inline-start" } },
      },
    },
  },
  defaultVariants: { align: "start" },
});

export const item = recipe({
  base: {
    display: "flex",
    alignItems: "center",
    gap: space(2),
    width: "100%",
    paddingInline: space(2.5),
    paddingBlock: space(2),
    borderRadius: vars.radius.sm,
    fontSize: vars.fontSize.sm,
    textAlign: "start",
    textDecoration: "none",
    whiteSpace: "nowrap",
    cursor: "pointer",
    outline: "none",
    selectors: {
      "&:hover, &:focus-visible, &:focus": { backgroundColor: vars.color.surfaceHover },
      "&[aria-disabled='true']": {
        color: vars.color.placeholder,
        cursor: "not-allowed",
        backgroundColor: "transparent",
      },
    },
  },
  variants: {
    tone: {
      default: { color: vars.color.foreground },
      danger: { color: vars.color.dangerText },
    },
  },
  defaultVariants: { tone: "default" },
});

export const separator = style({
  height: 1,
  marginBlock: space(1),
  marginInline: `calc(${space(1)} * -1)`,
  backgroundColor: vars.color.border,
});

export const triggerChevron = style({
  width: 16,
  height: 16,
  transition: "rotate 150ms ease-out",
  selectors: {
    "[aria-expanded='true'] > span > &": { rotate: "180deg" },
  },
  "@media": { "(prefers-reduced-motion: reduce)": { transition: "none" } },
});
