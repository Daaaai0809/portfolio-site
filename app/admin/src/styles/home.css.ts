import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const container = style({ paddingBlock: space(8), textAlign: "center" });

export const title = style({ fontSize: vars.fontSize["3xl"], fontWeight: vars.fontWeight.bold });

export const section = style({ marginTop: space(6) });

export const sectionTitle = style({ fontSize: vars.fontSize.xl, fontWeight: vars.fontWeight.bold });

export const error = style({ color: vars.color.danger[600] });

/** 現在の所属の編集フォーム (Home の中央に置き、中身は左揃えにする) */
export const form = style({
  display: "grid",
  gap: space(4),
  width: "min(100%, 36rem)",
  marginInline: "auto",
  marginTop: space(4),
  textAlign: "start",
});

export const formActions = style({ display: "flex", justifyContent: "flex-end", gap: space(2) });
