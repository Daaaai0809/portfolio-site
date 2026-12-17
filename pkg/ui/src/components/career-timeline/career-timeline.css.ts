import { keyframes, style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

/**
 * 表示する順番 (0 始まり)。アニメーションの開始を順番に遅らせる
 * NOTE: 値は要素の style 属性で渡す (コンポーネントの orderStyle)
 */
export const orderProperty = "--career-timeline-order";

const reveal = keyframes({
  from: { opacity: 0, transform: `translateY(${space(4)})` },
  to: { opacity: 1, transform: "none" },
});

export const root = style({});

export const list = style({
  display: "grid",
  gap: space(4),
  listStyle: "none",
});

/**
 * 経歴の 1 件 (年の区切り + カード)
 *
 * NOTE: 非表示にするのは JS が動く (island で表示の開始を切り替えられる) かつ、動きを減らす設定でないときだけ。
 *       JS が動かない環境・prefers-reduced-motion: reduce では最初から表示する
 */
export const item = style({
  display: "grid",
  gap: space(4),
  "@media": {
    "(scripting: enabled) and (prefers-reduced-motion: no-preference)": {
      opacity: 0,
      selectors: {
        [`${root}[data-revealed] &`]: {
          animation: `${reveal} 480ms cubic-bezier(0.2, 0.7, 0.3, 1) both`,
          animationDelay: `calc(var(${orderProperty}, 0) * 120ms)`,
        },
      },
    },
  },
});

/** 年の区切り (──── 2026 ────) */
export const divider = style({
  display: "flex",
  alignItems: "center",
  gap: space(3),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.muted,
  selectors: {
    "&::before, &::after": {
      content: '""',
      flexGrow: 1,
      borderTop: `1px solid ${vars.color.border}`,
    },
  },
});

export const header = style({
  display: "flex",
  alignItems: "center",
  gap: space(3),
  minWidth: 0,
});

export const icon = style({
  flexShrink: 0,
  width: space(12),
  height: space(12),
  borderRadius: vars.radius.md,
  border: `1px solid ${vars.color.border}`,
  backgroundColor: vars.color.surface,
  objectFit: "cover",
});

export const defaultIcon = style([
  icon,
  {
    padding: space(2.5),
    color: vars.color.subtle,
  },
]);

export const heading = style({
  display: "grid",
  gap: space(0.5),
  minWidth: 0,
  overflowWrap: "anywhere",
});

export const department = style({
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

export const period = style({
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});
