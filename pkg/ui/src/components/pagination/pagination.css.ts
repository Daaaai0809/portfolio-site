import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

export const pagination = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(3),
  flexWrap: "wrap",
});

export const summary = style({
  margin: 0,
  color: vars.color.muted,
  fontSize: vars.fontSize.sm,
  fontVariantNumeric: "tabular-nums",
});

export const list = style({
  display: "flex",
  alignItems: "center",
  gap: space(1),
  flexWrap: "wrap",
  listStyle: "none",
  margin: 0,
  padding: 0,
});

export const link = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: "2.25rem",
  height: "2.25rem",
  paddingInline: space(2),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  backgroundColor: vars.color.surface,
  color: vars.color.foreground,
  fontSize: vars.fontSize.sm,
  textDecoration: "none",
  fontVariantNumeric: "tabular-nums",
  transitionProperty: "background-color, border-color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover:not([aria-current='page'], [aria-disabled='true'])": {
      backgroundColor: vars.color.surfaceHover,
    },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
    "&[aria-current='page']": {
      backgroundColor: vars.color.primary[600],
      borderColor: vars.color.primary[600],
      color: vars.color.onPrimary,
      fontWeight: vars.fontWeight.bold,
    },
    "&[aria-disabled='true']": { opacity: 0.4, cursor: "not-allowed" },
  },
});

export const gap = style({ paddingInline: space(1), color: vars.color.muted });
