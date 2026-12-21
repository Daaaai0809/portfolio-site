import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: ListQueryForm の story 用のレイアウト

export const stack = style({ display: "grid", gap: space(6), maxWidth: "48rem" });

export const output = style({
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
  wordBreak: "break-all",
});
