// NOTE: Product の一覧・エディタに特有のスタイル (一覧・エディタに共通のものは contents.css.ts)
import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

/** 一覧のサムネイル (16:9) */
export const thumbnail = style({
  display: "block",
  width: "6rem",
  aspectRatio: "16 / 9",
  objectFit: "cover",
  borderRadius: vars.radius.sm,
  border: `1px solid ${vars.color.border}`,
  background: vars.color.background,
});

/** サムネイルが未設定のとき */
export const thumbnailEmpty = style([
  thumbnail,
  {
    display: "grid",
    placeItems: "center",
    color: vars.color.muted,
    fontSize: vars.fontSize.xs,
  },
]);

/** 使用技術のアイコン (チップの中) */
export const technologyIcon = style({
  width: "1rem",
  height: "1rem",
  objectFit: "contain",
  flexShrink: 0,
});

/** アイコン付きのチップ */
export const technologyChip = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(1),
});

/** 保存時に登録する使用技術 (新しい技術名) の一覧 */
export const newTechnologies = style({
  display: "flex",
  flexWrap: "wrap",
  gap: space(2),
  margin: 0,
  padding: 0,
  listStyle: "none",
});

/** 保存時に登録する使用技術のチップ (まだ保存していないことを破線で示す) */
export const newTechnology = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(1),
  padding: `${space(0.5)} ${space(1)} ${space(0.5)} ${space(3)}`,
  border: `1px dashed ${vars.color.primary[300]}`,
  borderRadius: vars.radius.full,
  background: vars.color.primary[50],
  color: vars.color.primary[900],
  fontSize: vars.fontSize.sm,
});

export const newTechnologyRemove = style({
  display: "inline-grid",
  placeItems: "center",
  width: "1.25rem",
  height: "1.25rem",
  padding: 0,
  border: "none",
  borderRadius: vars.radius.full,
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
  ":hover": { background: vars.color.primary[100] },
  ":focus-visible": { outline: `2px solid ${vars.color.primary[500]}`, outlineOffset: "1px" },
});

export const checkbox = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(2),
  fontSize: vars.fontSize.sm,
});

/** 欄の補足の説明 */
export const hint = style({
  margin: 0,
  color: vars.color.muted,
  fontSize: vars.fontSize.xs,
});

/** サムネイルの欄 */
export const thumbnailField = style({
  display: "flex",
  flexDirection: "column",
  gap: space(2),
  maxWidth: "28rem",
});
