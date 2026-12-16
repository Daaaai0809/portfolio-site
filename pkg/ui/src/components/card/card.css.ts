import { style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { space, vars } from "../../styles/tokens";

export const card = recipe({
  base: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    overflow: "hidden",
    border: `1px solid ${vars.color.border}`,
    borderRadius: vars.radius.lg,
    backgroundColor: vars.color.background,
    boxShadow: vars.shadow.xs,
    transitionProperty: "border-color, box-shadow",
    transitionDuration: "150ms",
    selectors: {
      // NOTE: カード全体がリンク (CardLink) のとき、hover で浮かせ、リンクのフォーカスをカードの枠で示す
      "&:has([data-card-link]):hover": {
        borderColor: vars.color.borderStrong,
        boxShadow: vars.shadow.md,
      },
      "&:has([data-card-link]:focus-visible)": {
        outline: `2px solid ${vars.color.ring}`,
        outlineOffset: "2px",
      },
    },
  },
  variants: {
    tone: {
      default: {},
      surface: { backgroundColor: vars.color.surface },
    },
  },
  defaultVariants: { tone: "default" },
});

export const body = recipe({
  base: {
    display: "grid",
    alignContent: "start",
    gap: space(2),
    flexGrow: 1,
  },
  variants: {
    padding: {
      sm: { padding: space(3) },
      md: { padding: space(5) },
      lg: { padding: space(8) },
    },
  },
  defaultVariants: { padding: "md" },
});

export const media = style({
  aspectRatio: "16 / 9",
  width: "100%",
  objectFit: "cover",
  backgroundColor: vars.color.surface,
  borderBottom: `1px solid ${vars.color.border}`,
});

export const title = style({
  fontSize: vars.fontSize.lg,
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
});

const clamp = (lines: number) =>
  ({
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
  }) as const;

/** 説明文。lines で指定した行数を超える分は "..." で省略する (既定: 2 行) */
export const text = recipe({
  base: {
    fontSize: vars.fontSize.sm,
    color: vars.color.muted,
  },
  variants: {
    lines: {
      1: clamp(1),
      2: clamp(2),
      3: clamp(3),
      none: {},
    },
  },
  defaultVariants: { lines: 2 },
});

/**
 * カード全体をクリックできるリンク。::after をカード全体に広げる
 * NOTE: カード内に別のリンク・ボタンを置くときは、position: relative と z-index: 1 を付けて上に出す
 */
export const link = style({
  color: "inherit",
  textDecoration: "none",
  outline: "none",
  selectors: {
    "&::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  },
});
