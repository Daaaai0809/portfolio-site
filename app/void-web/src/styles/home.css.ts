import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const title = style({
  color: vars.color.primary[500],
  fontSize: vars.fontSize["3xl"],
  marginBlockEnd: space(4),
});

export const card = style({
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  padding: space(4),
});
