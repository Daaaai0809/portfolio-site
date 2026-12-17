import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const container = style({ paddingBlock: space(8), textAlign: "center" });

export const title = style({ fontSize: vars.fontSize["3xl"], fontWeight: vars.fontWeight.bold });

export const section = style({ marginTop: space(6) });

export const sectionTitle = style({ fontSize: vars.fontSize.xl, fontWeight: vars.fontWeight.bold });

export const error = style({ color: vars.color.danger[600] });
