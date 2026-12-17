import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Modal の story 用のレイアウト

export const row = style({ display: "flex", flexWrap: "wrap", gap: space(3) });

export const text = style({ fontSize: vars.fontSize.sm, lineHeight: vars.lineHeight.relaxed });

export const paragraphs = style({ display: "grid", gap: space(3) });

export const result = style({
  marginTop: space(4),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});

export const error = style({ fontSize: vars.fontSize.sm, color: vars.color.dangerText });
