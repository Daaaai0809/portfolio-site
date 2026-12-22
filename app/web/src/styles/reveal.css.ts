import { space } from "@portfolio/ui/vars";
import { keyframes, style } from "@vanilla-extract/css";

const reveal = keyframes({
  from: { opacity: 0, transform: `translateY(${space(4)})` },
  to: { opacity: 1, transform: "none" },
});

/** 画面内に入った要素を表示するアニメーション (フェードイン + 下から上へ)。Home の各セクションと経歴のカードで共通にする */
export const revealAnimation = `${reveal} 480ms cubic-bezier(0.2, 0.7, 0.3, 1) both`;

/** 続けて表示する要素の、1 件ごとの遅れ */
export const REVEAL_INTERVAL = "120ms";

/**
 * 同時に画面内に入った要素の中での順番 (0 始まり)。アニメーションの開始を順番に遅らせる
 * NOTE: 値は要素の style で渡す (HomeReveal)
 */
export const orderProperty = "--reveal-order";

/** スクロールに合わせて表示する範囲。この中の item だけを、画面内に入るまで非表示にする (HomeReveal と組み合わせて使う) */
export const root = style({});

/**
 * 画面内に入ったときに表示する要素
 *
 * NOTE: 非表示にするのは JS が動く (HomeReveal で表示の開始を切り替えられる) かつ、動きを減らす設定でないときだけ。
 *       JS が動かない環境・prefers-reduced-motion: reduce では最初から表示する
 */
export const item = style({
  // NOTE: grid の子に置いたとき、中身 (カルーセル等) の幅で広がらないようにする
  minWidth: 0,
  "@media": {
    "(scripting: enabled) and (prefers-reduced-motion: no-preference)": {
      selectors: {
        [`${root} &`]: { opacity: 0 },
        [`${root} &[data-revealed]`]: {
          animation: revealAnimation,
          animationDelay: `calc(var(${orderProperty}, 0) * ${REVEAL_INTERVAL})`,
        },
      },
    },
  },
});
