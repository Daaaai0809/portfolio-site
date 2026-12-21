import { space, vars } from "@portfolio/ui/vars";
import { globalStyle, style } from "@vanilla-extract/css";

const SIDEBAR_WIDTH = "15rem";

export const layout = style({
  display: "grid",
  gridTemplateColumns: `${SIDEBAR_WIDTH} minmax(0, 1fr)`,
  minHeight: "100dvh",
  "@media": {
    "(max-width: 48rem)": { gridTemplateColumns: "minmax(0, 1fr)" },
  },
});

// NOTE: デスクトップ幅ではビューポートの高さに固定し、ページ (main) が長くても伸びずにスクロール中も画面内に留める。
// 中身が画面より高いときはサイドバー内でスクロールする
export const sidebar = style({
  position: "sticky",
  top: 0,
  alignSelf: "start",
  height: "100dvh",
  overflowY: "auto",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  gap: space(6),
  padding: space(4),
  borderInlineEnd: `1px solid ${vars.color.border}`,
  background: vars.color.surface,
  "@media": {
    // NOTE: モバイル幅ではページの上に積むため、固定せず中身の高さにする
    "(max-width: 48rem)": {
      position: "static",
      height: "auto",
      overflowY: "visible",
      borderInlineEnd: "none",
      borderBlockEnd: `1px solid ${vars.color.border}`,
    },
  },
});

export const brand = style({
  fontSize: vars.fontSize.lg,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.foreground,
  textDecoration: "none",
  paddingInline: space(2),
});

export const navList = style({
  display: "flex",
  flexDirection: "column",
  gap: space(1),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

const navItemBase = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(2),
  paddingBlock: space(2),
  paddingInline: space(3),
  borderRadius: vars.radius.md,
  fontSize: vars.fontSize.sm,
  textDecoration: "none",
});

export const navLink = style([
  navItemBase,
  {
    color: vars.color.foreground,
    selectors: {
      "&:hover": { background: vars.color.surfaceHover },
      "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
      '&[aria-current="page"]': {
        background: vars.color.primary[100],
        color: vars.color.primary[900],
        fontWeight: vars.fontWeight.bold,
      },
    },
  },
]);

export const navDisabled = style([navItemBase, { color: vars.color.subtle, cursor: "default" }]);

export const navBadge = style({ fontSize: vars.fontSize.xs, color: vars.color.subtle });

export const account = style({
  marginTop: "auto",
  display: "flex",
  flexDirection: "column",
  gap: space(1),
  paddingInline: space(2),
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
  overflowWrap: "anywhere",
});

export const logout = style({ color: vars.color.link });

export const main = style({
  paddingBlock: space(8),
  paddingInline: space(6),
  minWidth: 0,
});

globalStyle(`${main} > *`, { maxWidth: "60rem", marginInline: "auto" });
