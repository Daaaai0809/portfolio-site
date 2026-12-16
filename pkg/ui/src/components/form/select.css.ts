import { globalStyle, style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

/** <select> と矢印 (chevron) を重ねるための枠 */
export const wrapper = recipe({
  base: {
    position: "relative",
    display: "grid",
    alignItems: "center",
  },
  variants: {
    fullWidth: {
      true: { width: "100%" },
      false: { width: "fit-content", minWidth: "8rem" },
    },
  },
  defaultVariants: { fullWidth: true },
});

/** form.css.ts の control に重ねる、<select> 固有のスタイル */
export const select = recipe({
  base: {
    gridArea: "1 / 1",
    appearance: "none",
    // NOTE: 右端の矢印の分だけ余白を取る
    paddingRight: space(9),
    cursor: "pointer",
    selectors: {
      "&:disabled": { cursor: "not-allowed" },
      // NOTE: 未選択 (placeholder の選択肢が選ばれている) のときは、入力欄の placeholder と同じ色にする
      "&:has(option[value='']:checked)": { color: vars.color.placeholder },
    },
  },
  variants: {
    size: {
      sm: { height: space(8), paddingLeft: space(2.5), fontSize: vars.fontSize.sm },
      md: {},
    },
  },
  defaultVariants: { size: "md" },
});

// NOTE: 開いたときの選択肢の文字は、未選択の色 (placeholder) を引き継がないようにする
globalStyle(`${select.classNames.base} option`, { color: vars.color.foreground });

export const chevron = style({
  gridArea: "1 / 1",
  justifySelf: "end",
  marginRight: space(3),
  width: 16,
  height: 16,
  color: vars.color.muted,
  // NOTE: 矢印の上をクリックしても <select> が開くよう、クリックを通す
  pointerEvents: "none",
  selectors: {
    "select:disabled + &": { opacity: 0.5 },
  },
});

/*
 * カスタマイズ可能な select (appearance: base-select)
 *
 * 対応しているブラウザでは、選択肢の一覧 (::picker(select)) を本体の下に出し、見た目をトークンに揃える。
 * 下に入りきらないときはブラウザが上に出す。対応していないブラウザではネイティブの表示のまま
 */
const baseSelect = "(appearance: base-select)";
// NOTE: csstype に base-select がまだないため型を合わせる
const appearanceBaseSelect = "base-select" as "auto";
const s = select.classNames.base;

globalStyle(s, {
  "@supports": {
    // NOTE: base-select では選択中の文字が上寄せになるため、縦中央に揃える
    [baseSelect]: { appearance: appearanceBaseSelect, display: "flex", alignItems: "center" },
  },
});

globalStyle(`${s}::picker(select)`, {
  "@supports": {
    [baseSelect]: {
      appearance: appearanceBaseSelect,
      // NOTE: 本体との間を少し空ける (上に出るときは上側に空く)
      marginBlock: space(1),
      padding: space(1),
      maxHeight: "18rem",
      border: `1px solid ${vars.color.border}`,
      borderRadius: vars.radius.md,
      backgroundColor: vars.color.background,
      color: vars.color.foreground,
      boxShadow: vars.shadow.md,
    },
  },
});

// NOTE: 矢印は全ブラウザで同じ見た目にするため自前の svg を使い、ブラウザの矢印は隠す。開いている間は上向きにする
globalStyle(`${s}::picker-icon`, {
  "@supports": { [baseSelect]: { display: "none" } },
});

globalStyle(`${s}:open + ${chevron}`, {
  "@supports": { [baseSelect]: { rotate: "180deg" } },
});

globalStyle(chevron, {
  "@supports": { [baseSelect]: { transition: "rotate 150ms ease-out" } },
  "@media": { "(prefers-reduced-motion: reduce)": { transition: "none" } },
});

globalStyle(`${s} option`, {
  "@supports": {
    [baseSelect]: {
      display: "flex",
      alignItems: "center",
      gap: space(2),
      paddingInline: space(2.5),
      paddingBlock: space(2),
      borderRadius: vars.radius.sm,
      fontSize: vars.fontSize.sm,
      // NOTE: optgroup の見出しの太さ・色を引き継がないようにする
      fontWeight: vars.fontWeight.normal,
      color: vars.color.foreground,
      cursor: "pointer",
    },
  },
});

globalStyle(`${s} option:hover, ${s} option:focus-visible`, {
  "@supports": {
    [baseSelect]: { backgroundColor: vars.color.surfaceHover, outline: "none" },
  },
});

globalStyle(`${s} option:checked`, {
  "@supports": {
    [baseSelect]: { fontWeight: vars.fontWeight.medium, color: vars.color.primary[700] },
  },
});

globalStyle(`${s} option:disabled`, {
  "@supports": {
    [baseSelect]: { color: vars.color.placeholder, cursor: "not-allowed" },
  },
});

// NOTE: 選択中の印 (✓) は右端に置く
globalStyle(`${s} option::checkmark`, {
  "@supports": {
    [baseSelect]: { order: 1, marginLeft: "auto", color: vars.color.primary[600] },
  },
});

// NOTE: placeholder の選択肢 (value="" の選べないもの) は一覧に出さない
globalStyle(`${s} option[value=""]:disabled`, {
  "@supports": { [baseSelect]: { display: "none" } },
});

globalStyle(`${s} optgroup`, {
  "@supports": {
    [baseSelect]: {
      paddingInline: space(2.5),
      paddingTop: space(2),
      fontSize: vars.fontSize.xs,
      fontWeight: vars.fontWeight.bold,
      color: vars.color.muted,
    },
  },
});
