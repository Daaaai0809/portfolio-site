import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

/** プロフィールの下に並べるセクション (経歴・ブログ・Product) */
export const section = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: "min(100%, 64rem)",
  marginInline: "auto",
  paddingInline: space(6),
  paddingBlock: space(16),
});

export const heading = style({
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
});

/**
 * 経歴セクション
 * NOTE: プロフィールから自動スクロールした後に画面の最上部に来るため、1 画面分の高さを確保する
 */
export const career = style({ minHeight: "100svh" });

/** セクションの中身がない・読み込めなかったときのメッセージ */
export const message = style({
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

/** 経歴のタイムラインの幅 (カードが広がりすぎないようにする) */
export const timeline = style({ width: "min(100%, 48rem)" });
