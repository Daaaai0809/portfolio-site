import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";
import { PAGE_MAX_WIDTH, PAGE_PADDING_INLINE } from "./site-header.css";

/**
 * 一覧のページの枠 (中身の幅をヘッダー・ブログの一覧 (blog.css の page) にそろえる)
 * NOTE: 広い画面では中身が 61rem になり、カード (最小 18rem) が 1 行に 3 枚並ぶ
 */
export const page = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: `min(100%, ${PAGE_MAX_WIDTH})`,
  marginInline: "auto",
  paddingInline: PAGE_PADDING_INLINE,
  paddingBlock: space(16),
});

/** 一覧の見出し (Home のセクションの見出しと同じく中央に置く) */
export const heading = style({
  margin: 0,
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  textAlign: "center",
});

export const grid = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 18rem), 1fr))",
  gap: space(6),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

/** 0 件・読み込めなかったときのメッセージ */
export const message = style({
  margin: 0,
  paddingBlock: space(8),
  textAlign: "center",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});
