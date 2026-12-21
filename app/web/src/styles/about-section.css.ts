import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

/**
 * About の中身 (プロフィール + 自己紹介の文章)
 * NOTE: 経歴のタイムラインと同じ幅にし、セクションの中央に置く
 */
export const root = style({
  display: "grid",
  gap: space(8),
  width: "min(100%, 48rem)",
  marginInline: "auto",
});

/** プロフィール (出身・生年月日・所属)。浮いたカードにする */
export const profile = style({
  display: "grid",
  gap: space(3),
  padding: space(6),
  borderRadius: vars.radius.xl,
  border: `1px solid ${vars.color.border}`,
  background: vars.color.surface,
  boxShadow: vars.shadow.sm,
});

/** 項目名と値の 1 行。狭い画面では項目名を上、値を下に並べる */
export const row = style({
  display: "grid",
  gridTemplateColumns: "6rem 1fr",
  gap: space(4),
  alignItems: "baseline",
  "@media": {
    "(width <= 40rem)": { gridTemplateColumns: "1fr", gap: space(1) },
  },
});

export const term = style({
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.muted,
});

export const description = style({
  color: vars.color.foreground,
  overflowWrap: "anywhere",
});

/** 自己紹介の文章 (左揃え) */
export const text = style({
  display: "grid",
  gap: space(4),
  textAlign: "start",
});

/** 段落。段落の中の改行 (\n) はそのまま改行する */
export const paragraph = style({
  whiteSpace: "pre-line",
  lineHeight: vars.lineHeight.relaxed,
  color: vars.color.foreground,
});
