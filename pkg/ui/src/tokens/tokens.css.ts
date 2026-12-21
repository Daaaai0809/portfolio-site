import { style } from "@vanilla-extract/css";
import { space, vars } from "../styles/tokens";

// NOTE: Tokens の story 用のスタイル

export const section = style({ marginBottom: space(10) });

export const heading = style({
  marginBottom: space(4),
  fontSize: vars.fontSize.xl,
  fontWeight: vars.fontWeight.bold,
});

export const subheading = style({ marginBottom: space(2), fontWeight: vars.fontWeight.bold });

export const scale = style({ marginBottom: space(6) });

export const row = style({ display: "flex", flexWrap: "wrap", gap: space(3) });

export const swatch = style({ width: space(24) });

export const swatchColor = style({
  height: space(14),
  borderRadius: vars.radius.md,
  border: `1px solid ${vars.color.border}`,
});

export const label = style({
  marginTop: space(1),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
});

export const note = style({ fontSize: vars.fontSize.xs, color: vars.color.subtle });

export const text = style({ marginBottom: space(2) });

export const sizeLabel = style({
  display: "inline-block",
  width: space(28),
  marginRight: space(4),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});

export const spacingRow = style({
  display: "flex",
  alignItems: "center",
  gap: space(4),
  marginBottom: space(2),
});

export const spacingBar = style({
  height: space(4),
  borderRadius: vars.radius.sm,
  backgroundColor: vars.color.primary[500],
});

export const shapeItem = style({ textAlign: "center" });

export const radiusBox = style({
  width: space(20),
  height: space(20),
  border: `1px solid ${vars.color.borderStrong}`,
  backgroundColor: vars.color.surface,
});

export const shadowBox = style({
  width: space(24),
  height: space(24),
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.background,
});

export const shapeRow = style({ display: "flex", flexWrap: "wrap", gap: space(6) });
