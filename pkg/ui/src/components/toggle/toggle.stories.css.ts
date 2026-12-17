import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Toggle の story 用のレイアウト

export const stack = style({ display: "grid", gap: space(5), maxWidth: "28rem" });

export const result = style({
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});
