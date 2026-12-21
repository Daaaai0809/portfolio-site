import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const count = style({
  paddingBlock: space(2),
  fontSize: vars.fontSize["2xl"],
});

export const button = style({
  paddingInline: space(4),
  paddingBlock: space(2),
  borderRadius: vars.radius.sm,
  backgroundColor: vars.color.primary[600],
  color: vars.color.onPrimary,
  cursor: "pointer",
});
