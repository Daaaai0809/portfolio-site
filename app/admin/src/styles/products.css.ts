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

/** 欄の補足の説明 */
export const hint = style({
  margin: 0,
  color: vars.color.muted,
  fontSize: vars.fontSize.xs,
});

/** エディタのサムネイルの一覧 */
export const thumbnailList = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(12rem, 1fr))",
  gap: space(3),
  margin: 0,
  padding: 0,
  listStyle: "none",
});

export const thumbnailItem = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: space(2),
  padding: space(2),
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  cursor: "grab",
  selectors: {
    '&[data-dragging="true"]': { opacity: 0.5, borderStyle: "dashed" },
  },
});

/** 公開サイトの Product のページと同じ 16:9 で表示する */
export const thumbnailImage = style({
  display: "block",
  width: "100%",
  aspectRatio: "16 / 9",
  objectFit: "cover",
  borderRadius: vars.radius.md,
  background: vars.color.background,
});

/** 画像の左上に重ねるラベル */
export const thumbnailLabels = style({
  position: "absolute",
  top: space(3),
  left: space(3),
  display: "flex",
  gap: space(1),
});

export const thumbnailLabel = style({
  padding: `${space(0.5)} ${space(2)}`,
  borderRadius: vars.radius.full,
  background: vars.color.primary[600],
  color: vars.color.onPrimary,
  fontSize: vars.fontSize.xs,
});

/** まだ保存していないことを破線で示す */
export const thumbnailUnsaved = style([
  thumbnailLabel,
  {
    border: `1px dashed ${vars.color.primary[300]}`,
    background: vars.color.primary[50],
    color: vars.color.primary[900],
  },
]);

/** カードの下の操作 (左に並べ替え、右下に削除) */
export const thumbnailActions = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(1),
});

export const thumbnailMoves = style({ display: "flex", gap: space(1) });

export const thumbnailsEmpty = style({
  margin: 0,
  padding: space(6),
  border: `1px dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
  color: vars.color.muted,
  fontSize: vars.fontSize.sm,
  textAlign: "center",
});

/** 削除の確認のモーダルの中身 (削除する画像とエラー) */
export const thumbnailDeleteBody = style({ display: "grid", gap: space(3) });

export const visuallyHidden = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
});
