import { globalStyle, style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

export const form = style({
  display: "grid",
  gap: space(4),
  minWidth: 0,
});

/** キーワードの入力欄と検索ボタンの行 */
export const searchRow = style({
  display: "flex",
  gap: space(2),
  minWidth: 0,
});

export const searchInput = style({ flex: 1, minWidth: 0 });

/** 件数・並び順などのセレクトボックスの行 */
export const selectRow = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(3),
});

export const selectLabel = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(2),
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
  whiteSpace: "nowrap",
});

export const reset = style({
  marginInlineStart: "auto",
  fontSize: vars.fontSize.sm,
  color: vars.color.link,
  selectors: {
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

/** 読み上げにだけ伝えるラベル */
export const visuallyHidden = style({
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
});

// NOTE: FilterChips

export const fieldset = style({
  display: "grid",
  gap: space(2),
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: "none",
});

export const legend = style({
  padding: 0,
  marginBottom: space(2),
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.muted,
});

export const chips = style({
  display: "flex",
  flexWrap: "wrap",
  gap: space(2),
  listStyle: "none",
  margin: 0,
  padding: 0,
});

export const chip = style({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  gap: space(1.5),
  height: space(8),
  paddingInline: space(3),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  backgroundColor: vars.color.background,
  color: vars.color.foreground,
  fontSize: vars.fontSize.sm,
  cursor: "pointer",
  userSelect: "none",
  transitionProperty: "background-color, border-color, color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { borderColor: vars.color.borderStrong },
    "&:has(input:checked)": {
      borderColor: vars.color.primary[600],
      backgroundColor: vars.color.primary[600],
      color: vars.color.onPrimary,
    },
    "&:has(input:focus-visible)": {
      outline: `2px solid ${vars.color.ring}`,
      outlineOffset: "2px",
    },
  },
});

/** チェックボックスは見えなくし、チップ全体で選択状態を示す (操作・読み上げはチェックボックスのまま) */
export const chipInput = style({
  position: "absolute",
  inset: 0,
  margin: 0,
  opacity: 0,
  cursor: "pointer",
});

export const chipIcon = style({
  width: space(4),
  height: space(4),
  objectFit: "contain",
  flexShrink: 0,
});

globalStyle(`${chip}:has(input:checked) ${chipIcon}`, {
  // NOTE: 塗りつぶしの背景でもアイコンが見えるよう、白い下地を敷く
  borderRadius: vars.radius.sm,
  backgroundColor: "#fff",
  padding: 1,
});
