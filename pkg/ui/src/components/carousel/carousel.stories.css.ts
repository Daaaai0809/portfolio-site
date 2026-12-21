import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Carousel の story 用のレイアウト

export const stack = style({ display: "grid", gap: space(8) });

export const caption = style({
  marginBottom: space(2),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});

/** 親の幅を示す枠 (幅は story の style 属性で指定する) */
export const frame = style({
  paddingBlock: space(2),
  borderInline: `1px dashed ${vars.color.border}`,
});
