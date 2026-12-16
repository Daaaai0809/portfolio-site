import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

export const root = style({
  containerType: "inline-size",
});

export const link = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  minHeight: space(28),
  overflow: "hidden",
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.background,
  color: vars.color.foreground,
  textDecoration: "none",
  transitionProperty: "border-color, background-color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": {
      borderColor: vars.color.borderStrong,
      backgroundColor: vars.color.surface,
    },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.ring}`,
      outlineOffset: "2px",
    },
  },
});

export const body = style({
  display: "grid",
  alignContent: "center",
  gap: space(1),
  minWidth: 0,
  paddingInline: space(4),
  paddingBlock: space(3),
});

const clamp = (lines: number) =>
  ({
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
  }) as const;

export const title = style({
  ...clamp(2),
  fontSize: vars.fontSize.base,
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  overflowWrap: "anywhere",
});

// NOTE: 説明は 1 行に収め、はみ出す分は "..." で省略する
export const description = style({
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

export const site = style({
  display: "flex",
  alignItems: "center",
  gap: space(1.5),
  minWidth: 0,
  marginTop: space(1),
  fontSize: vars.fontSize.xs,
  color: vars.color.muted,
  whiteSpace: "nowrap",
});

export const favicon = style({
  flexShrink: 0,
  width: 16,
  height: 16,
  borderRadius: vars.radius.sm,
  selectors: {
    // NOTE: 読み込めなかったとき (onerror で data-failed を付ける) は隠し、代わりに地球儀のアイコンを出す
    "&[data-failed]": { display: "none" },
  },
});

export const fallbackIcon = style({
  flexShrink: 0,
  display: "none",
  width: 16,
  height: 16,
  color: vars.color.subtle,
  selectors: {
    [`${favicon}[data-failed] + &, &:first-child`]: { display: "block" },
  },
});

export const siteName = style({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
});

// NOTE: OGP 画像は 1.91:1 が一般的。カードの幅が狭いとき (スマホ等) は画像を出さない
export const image = style({
  width: "12rem",
  height: "100%",
  objectFit: "cover",
  backgroundColor: vars.color.surface,
  borderLeft: `1px solid ${vars.color.border}`,
  "@container": {
    "(max-width: 30rem)": { display: "none" },
  },
});
