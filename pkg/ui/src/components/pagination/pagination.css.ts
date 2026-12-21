import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

export const nav = style({
  display: "grid",
  justifyItems: "center",
  gap: space(3),
});

export const summary = style({
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  alignItems: "center",
  gap: space(1),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

/** ページ番号・前後のリンク。いまのページ (aria-current) は塗りつぶし、押せない前後 (aria-disabled) は薄くする */
export const link = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: space(9),
  height: space(9),
  paddingInline: space(2),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  backgroundColor: vars.color.background,
  color: vars.color.foreground,
  fontSize: vars.fontSize.sm,
  fontVariantNumeric: "tabular-nums",
  textDecoration: "none",
  transitionProperty: "background-color, border-color, color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover:not([aria-current='page'], [aria-disabled='true'])": {
      borderColor: vars.color.borderStrong,
      backgroundColor: vars.color.surfaceHover,
    },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
    "&[aria-current='page']": {
      borderColor: vars.color.primary[600],
      backgroundColor: vars.color.primary[600],
      color: vars.color.onPrimary,
      fontWeight: vars.fontWeight.bold,
    },
    "&[aria-disabled='true']": { opacity: 0.4, cursor: "not-allowed" },
  },
});

export const gap = style({
  minWidth: space(6),
  textAlign: "center",
  color: vars.color.muted,
});
