import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

/** フィードへのアイコンリンク */
export const link = style({
  display: "inline-grid",
  placeItems: "center",
  width: space(9),
  height: space(9),
  borderRadius: vars.radius.md,
  color: vars.color.muted,
  transitionProperty: "color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { color: vars.color.foreground },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});

export const icon = style({ width: space(5), height: space(5) });

/** 一覧の下 (ページ送りよりも下) の右端に置く、アイコンと文字のリンク */
export const textLink = style([
  link,
  {
    display: "inline-flex",
    alignItems: "center",
    justifySelf: "end",
    gap: space(2),
    width: "auto",
    paddingInline: space(2),
    fontSize: vars.fontSize.sm,
    fontWeight: vars.fontWeight.medium,
    textDecoration: "none",
  },
]);

/** 詳細の上の行 (一覧へ戻るリンクを左端、フィードへのリンクを右端に置く) */
export const backRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(4),
});
