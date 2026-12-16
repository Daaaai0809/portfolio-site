import { vars } from "./vars.css";

// NOTE: @portfolio/ui/vars のエントリ。vanilla-extract の .css.ts は関数を export できないため、
//       ヘルパー (space) はこのファイルで定義し、vars とあわせて export する
export { vars };

/** 余白: spacing (0.25rem) の n 倍 (例: space(4) → 1rem) */
export const space = (n: number) => `calc(${vars.spacing} * ${n})`;
