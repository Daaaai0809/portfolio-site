import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const list = style({
  display: "flex",
  flexWrap: "wrap",
  gap: space(3),
  listStyle: "none",
});

/** 丸いアイコンボタン (枠線のみ。hover で塗る) */
export const button = style({
  display: "inline-grid",
  placeItems: "center",
  width: space(11),
  height: space(11),
  border: `1px solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.full,
  color: vars.color.foreground,
  backgroundColor: "transparent",
  transitionProperty: "background-color, border-color, color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": {
      backgroundColor: vars.color.foreground,
      borderColor: vars.color.foreground,
      color: vars.color.background,
    },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.ring}`,
      outlineOffset: "2px",
    },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});

export const icon = style({ width: space(5), height: space(5) });
