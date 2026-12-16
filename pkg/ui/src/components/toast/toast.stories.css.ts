import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Toast の story 用のレイアウト

export const stack = style({ display: "grid", gap: space(4) });

export const row = style({ display: "flex", flexWrap: "wrap", gap: space(3) });

export const note = style({ fontSize: vars.fontSize.sm, color: vars.color.muted });
