import { vars } from "./vars.css";

// NOTE: @portfolio/ui/vars のエントリ。vanilla-extract の .css.ts は関数を export できないため、
//       ヘルパー (space) はこのファイルで定義し、vars とあわせて export する
export { vars };

/** 余白: spacing (0.25rem) の n 倍 (例: space(4) → 1rem) */
export const space = (n: number) => `calc(${vars.spacing} * ${n})`;

/**
 * ベースカラー #210033 の明度スケールの値 (oklch)。vars.color.primary の CSS 変数と同じ値
 * NOTE: CSS 変数を使えない処理 (OGP 画像の生成など) で使う。スタイルでは vars.color.primary を使う
 */
export { primary } from "./palette";
