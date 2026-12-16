import { style } from "@vanilla-extract/css";

// NOTE: つまみの動き。動き出しは速く、終わりに少し行き過ぎてから戻る (バネのような動き)
const springEasing = "cubic-bezier(0.34, 1.56, 0.64, 1)";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

export const field = style({ display: "grid", gap: space(1) });

export const root = recipe({
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: space(3),
    width: "fit-content",
    cursor: "pointer",
    selectors: {
      "&:has(input:disabled)": { cursor: "not-allowed", opacity: 0.5 },
    },
  },
  variants: {
    labelPosition: {
      // NOTE: 視覚上の並びだけを変える (読み上げ・フォーカスの順はスイッチ → ラベルのまま)
      end: {},
      start: { flexDirection: "row-reverse" },
    },
  },
  defaultVariants: { labelPosition: "end" },
});

/** スイッチ (input[type=checkbox][role=switch] の見た目を置き換える) */
export const control = recipe({
  base: {
    appearance: "none",
    position: "relative",
    flexShrink: 0,
    margin: 0,
    borderRadius: vars.radius.full,
    // NOTE: OFF は ON (primary) と見分けやすく、背景とのコントラストも取れるグレー寄りの色 (placeholder と同じ) にする
    backgroundColor: vars.color.placeholder,
    cursor: "inherit",
    transitionProperty: "background-color",
    transitionDuration: "200ms",
    transitionTimingFunction: "ease-out",
    selectors: {
      // つまみ
      "&::before": {
        content: '""',
        position: "absolute",
        top: 2,
        left: 2,
        borderRadius: vars.radius.full,
        backgroundColor: "#fff",
        boxShadow: vars.shadow.sm,
        transition: `transform 300ms ${springEasing}, width 200ms ease-out`,
      },
      "&:checked": { backgroundColor: vars.color.primary[600] },
      "&:hover:not(:disabled)": { backgroundColor: vars.color.muted },
      "&:checked:hover:not(:disabled)": { backgroundColor: vars.color.primary[700] },
      "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
    },
    "@media": {
      "(prefers-reduced-motion: reduce)": {
        transitionDuration: "0s",
        selectors: { "&::before": { transition: "none" } },
      },
    },
  },
  variants: {
    size: {
      sm: {
        width: "2.25rem",
        height: "1.25rem",
        selectors: {
          "&::before": { width: "1rem", height: "1rem" },
          "&:checked::before": { transform: "translateX(1rem)" },
          // 押している間はつまみを伸ばす (ON のときは左に伸ばす)
          "&:active:not(:disabled)::before": { width: "1.3rem" },
          "&:checked:active:not(:disabled)::before": { transform: "translateX(0.7rem)" },
        },
      },
      md: {
        width: "2.75rem",
        height: "1.5rem",
        selectors: {
          "&::before": { width: "1.25rem", height: "1.25rem" },
          "&:checked::before": { transform: "translateX(1.25rem)" },
          // 押している間はつまみを伸ばす (ON のときは左に伸ばす)
          "&:active:not(:disabled)::before": { width: "1.625rem" },
          "&:checked:active:not(:disabled)::before": { transform: "translateX(0.875rem)" },
        },
      },
    },
  },
  defaultVariants: { size: "md" },
});

export const text = style({ display: "grid", gap: space(0.5) });

export const label = style({
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.foreground,
});

const switchSelector = "input[role='switch']";

/** 状態の文字 (例: 公開 / 下書き)。チェックの状態に合わせて片方だけ出す */
export const stateOn = style({
  display: "none",
  fontSize: vars.fontSize.xs,
  color: vars.color.muted,
  selectors: {
    [`${switchSelector}:checked ~ ${text} &`]: { display: "inline" },
  },
});

export const stateOff = style({
  display: "inline",
  fontSize: vars.fontSize.xs,
  color: vars.color.muted,
  selectors: {
    [`${switchSelector}:checked ~ ${text} &`]: { display: "none" },
  },
});

export const description = style({
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});
