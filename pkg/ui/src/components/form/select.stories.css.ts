import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Select の story 用のレイアウト

export const stack = style({ display: "grid", gap: space(6), maxWidth: "28rem" });

export const toolbar = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(3),
  padding: space(3),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
});

export const toolbarLabel = style({ fontSize: vars.fontSize.sm, color: vars.color.muted });

export const result = style({
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});
