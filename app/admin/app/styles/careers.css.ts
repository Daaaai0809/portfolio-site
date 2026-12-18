import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const page = style({ display: "flex", flexDirection: "column", gap: space(6) });

export const header = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(4),
  flexWrap: "wrap",
});

export const title = style({ fontSize: vars.fontSize["2xl"], fontWeight: vars.fontWeight.bold });

export const lead = style({ color: vars.color.muted, fontSize: vars.fontSize.sm });

export const error = style({ color: vars.color.dangerText });

/** モーダル内の操作の失敗 (トーストはモーダルの後ろに隠れるため、モーダル内に表示する) */
export const dialogError = style({
  padding: `${space(2)} ${space(3)}`,
  color: vars.color.dangerText,
  border: `1px solid ${vars.color.dangerText}`,
  borderRadius: vars.radius.md,
  fontSize: vars.fontSize.sm,
});

export const empty = style({
  padding: space(8),
  textAlign: "center",
  color: vars.color.muted,
  border: `1px dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
});

export const list = style({
  display: "flex",
  flexDirection: "column",
  gap: space(2),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

export const item = style({
  display: "grid",
  gridTemplateColumns: "auto auto minmax(0, 1fr) auto",
  alignItems: "center",
  gap: space(3),
  padding: space(3),
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.xs,
  selectors: {
    '&[data-dragging="true"]': { opacity: 0.5, borderStyle: "dashed" },
  },
  "@media": {
    "(max-width: 40rem)": { gridTemplateColumns: "auto auto minmax(0, 1fr)" },
  },
});

export const handle = style({
  cursor: "grab",
  color: vars.color.subtle,
  fontSize: vars.fontSize.lg,
  lineHeight: 1,
  userSelect: "none",
  paddingInline: space(1),
});

export const icon = style({
  width: "3rem",
  height: "3rem",
  borderRadius: vars.radius.full,
  objectFit: "cover",
  background: vars.color.background,
  border: `1px solid ${vars.color.border}`,
});

export const body = style({
  display: "flex",
  flexDirection: "column",
  gap: space(0.5),
  minWidth: 0,
});

export const organization = style({ fontWeight: vars.fontWeight.bold });

export const department = style({ fontSize: vars.fontSize.sm });

export const period = style({ fontSize: vars.fontSize.sm, color: vars.color.muted });

export const summary = style({
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
});

export const actions = style({
  display: "flex",
  alignItems: "center",
  gap: space(1),
  flexWrap: "wrap",
  justifyContent: "flex-end",
  "@media": {
    "(max-width: 40rem)": { gridColumn: "1 / -1" },
  },
});

export const orderBar = style({
  position: "sticky",
  bottom: space(4),
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(3),
  flexWrap: "wrap",
  padding: space(3),
  background: vars.color.primary[50],
  border: `1px solid ${vars.color.primary[300]}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.md,
  color: vars.color.primary[900],
});

export const orderBarActions = style({ display: "flex", gap: space(2) });

export const form = style({ display: "flex", flexDirection: "column", gap: space(4) });

export const dateRow = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))",
  gap: space(4),
});

export const checkbox = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(2),
  fontSize: vars.fontSize.sm,
});

export const visuallyHidden = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
});
