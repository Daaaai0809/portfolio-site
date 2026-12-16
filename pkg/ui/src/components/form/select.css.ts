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
