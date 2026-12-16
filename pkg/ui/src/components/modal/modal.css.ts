import { globalStyle, keyframes, style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

const fadeIn = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const popIn = keyframes({
  from: { opacity: 0, transform: "translateY(8px) scale(0.98)" },
  to: { opacity: 1, transform: "none" },
});

export const dialog = recipe({
  base: {
    // NOTE: 中身 (panel) が dialog 全体を覆うよう padding は付けない。panel の外 (= dialog 自身) のクリックを背景のクリックとして扱う
    margin: "auto",
    padding: 0,
    width: `calc(100% - ${space(8)})`,
    maxHeight: `calc(100dvh - ${space(16)})`,
    overflow: "hidden",
    border: `1px solid ${vars.color.border}`,
    borderRadius: vars.radius.xl,
    backgroundColor: vars.color.background,
    color: vars.color.foreground,
    boxShadow: vars.shadow.lg,
    // NOTE: 本文がスクロールしない (短い) ときも、モーダル上のスクロール操作が後ろのページに伝わらないようにする
    overscrollBehavior: "contain",
    selectors: {
      "&[open]": { animation: `${popIn} 150ms ease-out` },
      "&::backdrop": {
        // NOTE: ダークテーマ (背景がベースカラー) でも暗幕とわかるよう、ベースカラーより暗い色にする
        backgroundColor: "rgb(10 0 16 / 0.6)",
        animation: `${fadeIn} 150ms ease-out`,
      },
      "&:focus-visible": { outline: "none" },
    },
    "@media": {
      "(prefers-reduced-motion: reduce)": {
        selectors: {
          "&[open], &::backdrop": { animation: "none" },
        },
      },
    },
  },
  variants: {
    size: {
      sm: { maxWidth: "24rem" },
      md: { maxWidth: "32rem" },
      lg: { maxWidth: "48rem" },
    },
  },
  defaultVariants: { size: "md" },
});

// NOTE: モーダルを開いている間は、後ろのページをスクロールさせない
globalStyle("html:has(dialog[data-modal][open])", { overflow: "hidden" });

export const panel = style({
  display: "grid",
  gridTemplateRows: "auto minmax(0, 1fr) auto",
  maxHeight: `calc(100dvh - ${space(16)})`,
});

export const header = style({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: space(4),
  paddingInline: space(6),
  paddingTop: space(6),
  paddingBottom: space(2),
});

export const title = style({
  fontSize: vars.fontSize.lg,
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
});

export const description = style({
  marginTop: space(1.5),
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

// NOTE: 本文はスクロールする領域なので、上下にも余白を持たせて最後の要素やフォーカスリング (outline) が切れないようにする
export const body = style({
  overflowY: "auto",
  // NOTE: 本文の端までスクロールしたとき、スクロールが後ろのページに伝わらない (スマホで弾まない) ようにする
  overscrollBehavior: "contain",
  paddingInline: space(6),
  paddingBlock: space(4),
  selectors: {
    // フッターがないときは、モーダルの下端までの余白をヘッダーの上と揃える
    "&:last-child": { paddingBottom: space(6) },
  },
});

export const footer = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: space(3),
  paddingInline: space(6),
  paddingTop: space(4),
  paddingBottom: space(6),
});

export const close = style({
  flexShrink: 0,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: space(8),
  height: space(8),
  marginRight: `calc(${space(2)} * -1)`,
  marginTop: `calc(${space(1)} * -1)`,
  borderRadius: vars.radius.md,
  color: vars.color.muted,
  cursor: "pointer",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover, color: vars.color.foreground },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});
