import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Popover / Tooltip の story 用のレイアウト

export const row = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(4),
});

export const center = style({
  display: "grid",
  placeItems: "center",
  gap: space(4),
  minHeight: "16rem",
});

export const text = style({ fontSize: vars.fontSize.sm, lineHeight: vars.lineHeight.relaxed });

export const link = style({ color: vars.color.link, textDecoration: "underline" });

export const label = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(1),
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
});

export const iconButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: space(9),
  height: space(9),
  border: `1px solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.md,
  color: vars.color.foreground,
  cursor: "pointer",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});
