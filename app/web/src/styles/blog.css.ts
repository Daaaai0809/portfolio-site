import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

// ---- ページの枠 ----

/** ブログの一覧・記事のページの枠 */
export const page = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: "min(100%, 48rem)",
  marginInline: "auto",
  paddingInline: space(6),
  paddingBlock: space(16),
});

export const pageHeading = style({
  margin: 0,
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
});

/** 一覧が空・読み込めなかったときのメッセージ */
export const message = style({
  margin: 0,
  paddingBlock: space(8),
  textAlign: "center",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

// ---- タグ ----

export const tagList = style({
  display: "flex",
  flexWrap: "wrap",
  gap: space(2),
  margin: 0,
  padding: 0,
  listStyle: "none",
});

/** タグのリンク (aria-pressed="true" / aria-current で選択中の見た目) */
export const tag = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(1.5),
  paddingBlock: space(1),
  paddingInline: space(3),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  backgroundColor: vars.color.surface,
  color: vars.color.foreground,
  fontSize: vars.fontSize.sm,
  lineHeight: vars.lineHeight.tight,
  textDecoration: "none",
  transitionProperty: "background-color, border-color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
    "&[aria-current='true']": {
      backgroundColor: vars.color.primary[600],
      borderColor: vars.color.primary[600],
      color: vars.color.onPrimary,
    },
  },
});

/** 記事に付いたタグ (一覧・記事の中の小さいもの) */
export const tagSmall = style([
  tag,
  { paddingBlock: space(0.5), paddingInline: space(2), fontSize: vars.fontSize.xs },
]);

export const tagCount = style({
  fontVariantNumeric: "tabular-nums",
  opacity: 0.75,
});

// ---- 一覧 ----

export const filters = style({ display: "grid", gap: space(4) });

export const filterLabel = style({
  margin: 0,
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.muted,
});

export const tagFilter = style({ display: "grid", gap: space(2) });

export const list = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderTop: `1px solid ${vars.color.border}`,
});

export const item = style({
  display: "grid",
  gap: space(2),
  paddingBlock: space(5),
  borderBottom: `1px solid ${vars.color.border}`,
});

export const itemTitle = style({
  margin: 0,
  fontSize: vars.fontSize.lg,
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
});

export const itemLink = style({
  color: vars.color.foreground,
  textDecoration: "none",
  selectors: {
    "&:hover": { color: vars.color.link, textDecoration: "underline" },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

/** 投稿日・編集日・閲覧数の並び */
export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  gap: `${space(1)} ${space(4)}`,
  margin: 0,
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
  fontVariantNumeric: "tabular-nums",
});

export const metaItem = style({ display: "flex", gap: space(1.5) });

export const metaTerm = style({ fontWeight: vars.fontWeight.medium });

export const metaValue = style({ margin: 0 });

// ---- 記事 ----

export const article = style({ display: "grid", gap: space(10) });

export const articleHeader = style({
  display: "grid",
  gap: space(4),
  paddingBottom: space(6),
  borderBottom: `1px solid ${vars.color.border}`,
});

export const articleTitle = style({
  margin: 0,
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  overflowWrap: "anywhere",
});

export const backLink = style({
  justifySelf: "start",
  fontSize: vars.fontSize.sm,
  color: vars.color.link,
  textDecoration: "none",
  selectors: { "&:hover": { textDecoration: "underline" } },
});
