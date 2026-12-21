import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const page = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: "min(100%, 72rem)",
  marginInline: "auto",
  paddingInline: space(6),
  paddingBlock: space(12),
});

export const heading = style({
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
});

export const grid = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 18rem), 1fr))",
  gap: space(6),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

/** 0 件・読み込めなかったときのメッセージ */
export const message = style({
  paddingBlock: space(12),
  textAlign: "center",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});
