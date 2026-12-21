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
  textAlign: "center",
});

/**
 * プロフィールの下のセクション (経歴・ブログ・Product) をまとめる枠
 * NOTE: プロフィールから自動スクロールした後に経歴の最上部が画面の最上部に来るよう、まとめて 1 画面分の高さを確保する。
 *       経歴のセクションだけに高さを持たせると、経歴が少ないときにブログとの間に大きな空白ができるため、余りはページの下端に出す
 */
export const sections = style({ minHeight: "100svh" });

/** セクションの中身がない・読み込めなかったときのメッセージ */
export const message = style({
  textAlign: "center",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

/**
 * 経歴のタイムラインの幅 (カードが広がりすぎないようにする。セクションの中央に置く)
 * NOTE: island は Void が要素で包むため、セクションの justify-items ではなく左右の auto の余白で中央に寄せる
 *       (justify-items: center だと包む要素が中身の幅に縮み、カードの文が短いとタイムラインも細くなる)
 */
export const timeline = style({ width: "min(100%, 48rem)", marginInline: "auto" });

/** 見出しから一覧 (/blog など) へのリンク */
export const headingLink = style({
  color: "inherit",
  textDecoration: "none",
  textUnderlineOffset: "0.2em",
  selectors: {
    "&:hover": { textDecoration: "underline" },
    "&:focus-visible": {
      outline: `2px solid ${vars.color.ring}`,
      outlineOffset: "2px",
    },
  },
});

/**
 * ブログ・Product のカルーセル (セクションの中央に置く)
 * NOTE: island は Void が要素で包むため、左右の auto の余白で中央に寄せる (経歴のタイムラインと同じ)
 */
export const carousel = style({ marginInline: "auto" });
