import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const main = style({
  display: "flex",
  minHeight: "100vh",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: space(4),
  padding: space(8),
  textAlign: "center",
});

export const title = style({ fontSize: vars.fontSize["3xl"], fontWeight: vars.fontWeight.bold });

export const link = style({ color: vars.color.link, textDecoration: "underline" });
