import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Carousel の story 用のレイアウト

export const frame = style({ maxWidth: "48rem" });

export const stack = style({ display: "grid", gap: space(8), maxWidth: "48rem" });

export const caption = style({
  marginBottom: space(2),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});
