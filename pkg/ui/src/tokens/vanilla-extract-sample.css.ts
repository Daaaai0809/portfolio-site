import { style } from "@vanilla-extract/css";
import { vars } from "../styles/vars.css";

// NOTE: Tokens の VanillaExtract story 用。vars (theme.css の CSS 変数) を vanilla-extract から参照する例
export const card = style({
  padding: `calc(${vars.spacing} * 6)`,
  maxWidth: "28rem",
  borderRadius: vars.radius.lg,
  border: `1px solid ${vars.color.border}`,
  backgroundColor: vars.color.surface,
  boxShadow: vars.shadow.md,
  color: vars.color.foreground,
  fontFamily: vars.font.sans,
});

export const title = style({
  marginBottom: `calc(${vars.spacing} * 2)`,
  fontWeight: 700,
  color: vars.color.primary[700],
});

export const code = style({
  fontFamily: vars.font.mono,
  fontSize: "0.875rem",
  color: vars.color.muted,
});

export const badge = style({
  display: "inline-block",
  marginTop: `calc(${vars.spacing} * 3)`,
  padding: `${vars.spacing} calc(${vars.spacing} * 2)`,
  borderRadius: vars.radius.sm,
  backgroundColor: vars.color.success[100],
  color: vars.color.success[800],
  fontSize: "0.75rem",
});
