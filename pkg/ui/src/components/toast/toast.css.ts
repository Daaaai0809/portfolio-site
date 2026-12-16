import { keyframes, style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

const slideIn = keyframes({
  from: { opacity: 0, transform: "translateY(8px) scale(0.98)" },
  to: { opacity: 1, transform: "none" },
});

/** 通知を積み重ねる領域 (画面の右下。狭い画面では下の中央) */
export const region = style({
  position: "fixed",
  zIndex: 1000,
  insetBlockEnd: space(4),
  insetInlineEnd: space(4),
  display: "flex",
  flexDirection: "column",
  gap: space(2),
  width: `min(24rem, calc(100vw - ${space(8)}))`,
  // NOTE: 通知のない部分はクリックを下のページに通す
  pointerEvents: "none",
  "@media": {
    "(max-width: 30rem)": { insetInlineEnd: "50%", transform: "translateX(50%)" },
  },
});

export const toast = recipe({
  base: {
    pointerEvents: "auto",
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr) auto",
    alignItems: "start",
    gap: space(3),
    padding: space(3),
    paddingInlineStart: space(4),
    border: `1px solid ${vars.color.border}`,
    borderInlineStartWidth: 4,
    borderRadius: vars.radius.md,
    backgroundColor: vars.color.background,
    color: vars.color.foreground,
    boxShadow: vars.shadow.lg,
    animation: `${slideIn} 180ms ease-out`,
    "@media": {
      "(prefers-reduced-motion: reduce)": { animation: "none" },
    },
  },
  variants: {
    tone: {
      success: { borderInlineStartColor: vars.color.success[600] },
      info: { borderInlineStartColor: vars.color.info[600] },
      caution: { borderInlineStartColor: vars.color.caution[500] },
      danger: { borderInlineStartColor: vars.color.danger[600] },
    },
  },
  defaultVariants: { tone: "info" },
});

export const icon = recipe({
  base: { width: 20, height: 20, marginTop: 1 },
  variants: {
    tone: {
      success: { color: vars.color.success[600] },
      info: { color: vars.color.info[600] },
      caution: { color: vars.color.caution[600] },
      danger: { color: vars.color.danger[600] },
    },
  },
});

export const body = style({ display: "grid", gap: space(0.5), minWidth: 0 });

export const title = style({ fontSize: vars.fontSize.sm, fontWeight: vars.fontWeight.bold });

export const message = style({
  fontSize: vars.fontSize.sm,
  lineHeight: vars.lineHeight.normal,
  overflowWrap: "anywhere",
});

export const close = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: space(7),
  height: space(7),
  marginTop: `calc(${space(1)} * -1)`,
  marginInlineEnd: `calc(${space(1)} * -1)`,
  borderRadius: vars.radius.sm,
  color: vars.color.muted,
  cursor: "pointer",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover, color: vars.color.foreground },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});
