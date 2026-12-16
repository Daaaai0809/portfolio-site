import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: フォームの story 用のレイアウト

export const stack = style({ display: "grid", gap: space(6), maxWidth: "32rem" });

export const actions = style({ display: "flex", gap: space(3) });

export const formError = style({
  padding: space(3),
  borderRadius: vars.radius.md,
  backgroundColor: vars.color.danger[50],
  color: vars.color.danger[800],
  fontSize: vars.fontSize.sm,
});
