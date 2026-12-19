import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const container = style({ paddingBlock: space(8), textAlign: "center" });

export const title = style({ fontSize: vars.fontSize["3xl"], fontWeight: vars.fontWeight.bold });
