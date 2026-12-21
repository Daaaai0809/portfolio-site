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
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: space(2),
});

export const empty = style({
  padding: space(8),
  textAlign: "center",
  color: vars.color.muted,
  border: `1px dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
});

export const tableWrapper = style({
  overflowX: "auto",
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.xs,
});

export const table = style({
  width: "100%",
  borderCollapse: "collapse",
  fontSize: vars.fontSize.sm,
});

export const headCell = style({
  padding: `${space(2)} ${space(4)}`,
  textAlign: "left",
  fontWeight: vars.fontWeight.bold,
  color: vars.color.muted,
  borderBottom: `1px solid ${vars.color.border}`,
  whiteSpace: "nowrap",
});

export const cell = style({
  padding: `${space(3)} ${space(4)}`,
  borderBottom: `1px solid ${vars.color.border}`,
  verticalAlign: "middle",
  selectors: {
    "tr:last-child > &": { borderBottom: "none" },
  },
});

export const iconCell = style({ width: "1%" });

export const icon = style({
  display: "block",
  width: "2.5rem",
  height: "2.5rem",
  borderRadius: vars.radius.md,
  objectFit: "contain",
  background: vars.color.background,
  border: `1px solid ${vars.color.border}`,
});

export const name = style({
  width: "100%",
  textAlign: "left",
  fontWeight: vars.fontWeight.bold,
  overflowWrap: "anywhere",
});

export const count = style({ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" });

export const numeric = style({ textAlign: "right" });

export const actions = style({
  display: "flex",
  justifyContent: "flex-end",
  gap: space(1),
});

export const actionsCell = style({ whiteSpace: "nowrap" });

export const form = style({ display: "flex", flexDirection: "column", gap: space(4) });

export const dialogText = style({ fontSize: vars.fontSize.sm });

export const checkbox = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(2),
  fontSize: vars.fontSize.sm,
});
