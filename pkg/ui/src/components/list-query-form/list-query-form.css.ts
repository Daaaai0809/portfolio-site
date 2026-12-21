import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

export const form = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-end",
  gap: `${space(3)} ${space(4)}`,
});

export const item = style({ display: "grid", gap: space(1) });

export const keyword = style([item, { flex: "1 1 16rem", minWidth: 0 }]);

export const label = style({
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.muted,
});

export const keywordRow = style({ display: "flex", gap: space(2) });

export const input = style({ flex: 1, minWidth: 0 });
