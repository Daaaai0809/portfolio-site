import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Card / LinkCard の story 用のレイアウト

export const grid = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))",
  gap: space(6),
  listStyle: "none",
});

export const stack = style({ display: "grid", gap: space(4), maxWidth: "40rem" });

export const narrow = style({ maxWidth: "22rem" });

export const meta = style({
  display: "flex",
  gap: space(2),
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});

export const caption = style({
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});
