import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const page = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: "min(100%, 48rem)",
  marginInline: "auto",
  paddingInline: space(6),
  paddingBlock: space(12),
});

export const back = style({
  justifySelf: "start",
  fontSize: vars.fontSize.sm,
  color: vars.color.link,
  selectors: {
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

export const header = style({
  display: "grid",
  gap: space(4),
});

export const title = style({
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  overflowWrap: "anywhere",
});

/** 投稿日・編集日・閲覧数 */
export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  columnGap: space(5),
  rowGap: space(1),
  margin: 0,
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

export const metaItem = style({
  display: "flex",
  gap: space(1.5),
});

export const metaTerm = style({ fontWeight: vars.fontWeight.medium });

export const metaValue = style({ margin: 0, fontVariantNumeric: "tabular-nums" });

export const thumbnail = style({
  display: "block",
  width: "100%",
  aspectRatio: "16 / 9",
  objectFit: "cover",
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
});

export const message = style({
  paddingBlock: space(12),
  textAlign: "center",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});
