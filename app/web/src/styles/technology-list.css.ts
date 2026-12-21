import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(2),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

export const icon = style({
  display: "block",
  width: space(6),
  height: space(6),
  objectFit: "contain",
});

/** 表示しきれなかった技術の数 (+N) */
export const more = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.muted,
});

/** 技術名つきのチップ (詳細ページ) */
export const chip = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(2),
  height: space(8),
  paddingInline: space(3),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  backgroundColor: vars.color.background,
  color: vars.color.foreground,
  fontSize: vars.fontSize.sm,
  textDecoration: "none",
  transitionProperty: "border-color, background-color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { borderColor: vars.color.borderStrong, backgroundColor: vars.color.surfaceHover },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

export const chipIcon = style({
  width: space(4),
  height: space(4),
  objectFit: "contain",
});
