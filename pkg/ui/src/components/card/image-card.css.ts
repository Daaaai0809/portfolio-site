import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

export const card = style({
  position: "relative",
  display: "block",
  overflow: "hidden",
  aspectRatio: "16 / 9",
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
  boxShadow: vars.shadow.xs,
  color: "#fff",
  textDecoration: "none",
  transitionProperty: "border-color, box-shadow",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { borderColor: vars.color.borderStrong, boxShadow: vars.shadow.md },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

export const image = style({
  width: "100%",
  height: "100%",
  objectFit: "cover",
  transition: "transform 300ms ease-out",
  selectors: {
    [`${card}:hover &`]: { transform: "scale(1.03)" },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});

/** 画像が未設定のときのプレースホルダ (ベースカラーのグラデーションに画像のアイコン) */
export const placeholder = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  height: "100%",
  backgroundImage: `linear-gradient(135deg, ${vars.color.primary[700]}, ${vars.color.primary[950]})`,
  color: vars.color.primary[300],
});

export const placeholderIcon = style({
  width: "20%",
  maxWidth: space(16),
  height: "auto",
  // NOTE: 下部のタイトルと重ならないよう、少し上に寄せる
  marginBottom: "8%",
});

// NOTE: 画像の明るさによらず白い文字が読めるよう、下部に黒のグラデーションを敷く
export const caption = style({
  position: "absolute",
  insetInline: 0,
  insetBlockEnd: 0,
  paddingInline: space(4),
  paddingBlockStart: space(10),
  paddingBlockEnd: space(3),
  backgroundImage: "linear-gradient(to top, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0.45) 55%, transparent)",
});

export const title = style({
  display: "block",
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  fontSize: vars.fontSize.base,
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  textShadow: "0 1px 2px rgb(0 0 0 / 0.5)",
});
