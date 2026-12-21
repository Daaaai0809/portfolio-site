import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";
import { HEADER_SPACE } from "./site-header.css";

/**
 * Home のページ全体
 * NOTE: プロフィールを固定したヘッダーの下 (画面の最上部) から表示するため、レイアウトがページの先頭に入れるヘッダーの分の余白を打ち消す
 */
export const main = style({ marginTop: `calc(-1 * ${HEADER_SPACE})` });

/** プロフィールの下に並べるセクション (About・経歴・ブログ・Product) */
export const section = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: "min(100%, 64rem)",
  marginInline: "auto",
  paddingInline: space(6),
  paddingBlock: space(16),
  selectors: {
    // NOTE: プロフィールから自動スクロールすると About (先頭のセクション) の最上部が画面の最上部に来るため、
    //       見出しが固定したヘッダーの下に隠れないよう、ヘッダーの分だけ上の余白を広げる
    // NOTE: ヘッダーの About (/#about) で移動したときも、自動スクロールと同じく About の最上部を画面の最上部に合わせる
    //       (html の scroll-padding-top の分を打ち消す。見出しは上の余白でヘッダーの下に出る)
    "&:first-child": {
      paddingTop: `calc(${HEADER_SPACE} + ${space(4)})`,
      scrollMarginTop: `calc(-1 * ${HEADER_SPACE})`,
    },
  },
});

export const heading = style({
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  textAlign: "center",
});

/**
 * プロフィールの下のセクション (About・経歴・ブログ・Product) をまとめる枠
 * NOTE: プロフィールから自動スクロールした後に About の最上部が画面の最上部に来るよう、まとめて 1 画面分の高さを確保する。
 *       先頭のセクションだけに高さを持たせると、中身が少ないときに次のセクションとの間に大きな空白ができるため、余りはページの下端に出す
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
