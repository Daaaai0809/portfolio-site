import { keyframes, style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

const spin = keyframes({ to: { transform: "rotate(360deg)" } });

/** 無効 (disabled / aria-disabled / loading) のときに hover 等の見た目を変えないためのセレクター */
const interactive = "&:not(:disabled, [aria-disabled='true'], [aria-busy='true'])";

export const button = recipe({
  base: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space(2),
    border: "1px solid transparent",
    borderRadius: vars.radius.md,
    fontFamily: vars.font.sans,
    fontWeight: vars.fontWeight.medium,
    lineHeight: 1,
    whiteSpace: "nowrap",
    textDecoration: "none",
    cursor: "pointer",
    userSelect: "none",
    transitionProperty: "background-color, border-color, color, box-shadow",
    transitionDuration: "150ms",
    selectors: {
      "&:focus-visible": {
        outline: `2px solid ${vars.color.ring}`,
        outlineOffset: "2px",
      },
      // NOTE: loading 中の <button> も disabled にするが、見た目は無効 (半透明) にしない
      "&:disabled:not([aria-busy='true']), &[aria-disabled='true']": {
        opacity: 0.5,
        cursor: "not-allowed",
      },
      "&[aria-busy='true']": {
        cursor: "progress",
      },
    },
  },
  variants: {
    variant: {
      primary: {
        backgroundColor: vars.color.primary[600],
        color: vars.color.onPrimary,
        selectors: {
          [`${interactive}:hover`]: { backgroundColor: vars.color.primary[700] },
          [`${interactive}:active`]: { backgroundColor: vars.color.primary[800] },
        },
      },
      secondary: {
        backgroundColor: vars.color.surface,
        borderColor: vars.color.borderStrong,
        color: vars.color.foreground,
        selectors: {
          [`${interactive}:hover`]: { backgroundColor: vars.color.surfaceHover },
          [`${interactive}:active`]: { borderColor: vars.color.ring },
        },
      },
      ghost: {
        backgroundColor: "transparent",
        color: vars.color.foreground,
        selectors: {
          [`${interactive}:hover`]: { backgroundColor: vars.color.surfaceHover },
          [`${interactive}:active`]: { backgroundColor: vars.color.surface },
        },
      },
      danger: {
        backgroundColor: vars.color.danger[600],
        color: vars.color.onPrimary,
        selectors: {
          "&:focus-visible": { outlineColor: vars.color.danger[500] },
          [`${interactive}:hover`]: { backgroundColor: vars.color.danger[700] },
          [`${interactive}:active`]: { backgroundColor: vars.color.danger[800] },
        },
      },
    },
    size: {
      sm: {
        height: space(8),
        paddingInline: space(3),
        fontSize: vars.fontSize.sm,
      },
      md: {
        height: space(10),
        paddingInline: space(4),
        fontSize: vars.fontSize.sm,
      },
      lg: {
        height: space(12),
        paddingInline: space(6),
        fontSize: vars.fontSize.base,
      },
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "md",
  },
});

export type ButtonVariants = NonNullable<RecipeVariants<typeof button>>;

/**
 * loading 中は文字を隠して幅を保ち、スピナーを中央に重ねる
 * NOTE: visibility: hidden だとアクセシブルな名前も消えるため、opacity で見た目だけ隠す
 */
export const label = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(2),
  selectors: {
    [`[aria-busy='true'] > &`]: { opacity: 0 },
  },
});

export const spinner = style({
  position: "absolute",
  inset: 0,
  margin: "auto",
  width: "1em",
  height: "1em",
  border: "2px solid currentcolor",
  borderRightColor: "transparent",
  borderRadius: vars.radius.full,
  animation: `${spin} 0.7s linear infinite`,
  "@media": {
    "(prefers-reduced-motion: reduce)": { animationDuration: "1.6s" },
  },
});
