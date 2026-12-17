import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Button の story 用のレイアウト

export const grid = style({
  display: "grid",
  gridTemplateColumns: "6rem repeat(3, max-content)",
  alignItems: "center",
  gap: space(4),
});

export const row = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(3),
});

export const stack = style({ display: "grid", gap: space(6) });

export const caption = style({
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});
