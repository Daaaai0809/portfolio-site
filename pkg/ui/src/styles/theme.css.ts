import { createGlobalTheme, globalStyle } from "@vanilla-extract/css";
import { vars } from "./vars.css";

/*
 * デザイントークンの値
 *
 * カラースケール: ベースカラー #210033 (oklch(19.1% 0.097 310.05)) の色相を固定し、明度を調整したもの。
 * 950 がベースカラーそのもの。chroma は sRGB の色域に収まる範囲で中間の明度ほど高くしている
 *
 * セマンティックカラー: Tailwind CSS の既定のパレット (green / blue / amber / red) と同じ値
 * 50/100: 背景, 500/600: アイコン・塗り, 700/800: テキスト・hover
 */
const primary = {
  50: "oklch(97.5% 0.014 310.05)",
  100: "oklch(94.5% 0.032 310.05)",
  200: "oklch(88.5% 0.069 310.05)",
  300: "oklch(80% 0.12 310.05)",
  400: "oklch(70% 0.17 310.05)",
  500: "oklch(60% 0.2 310.05)",
  600: "oklch(51% 0.21 310.05)",
  700: "oklch(43% 0.19 310.05)",
  800: "oklch(35.5% 0.16 310.05)",
  900: "oklch(28.5% 0.13 310.05)",
  950: "oklch(19.1% 0.097 310.05)",
};

const p = vars.color.primary;

/** 用途ごとの色の名前 (vars.color のうちテーマで切り替わるもの) */
const roleKeys = {
  background: true,
  surface: true,
  surfaceHover: true,
  foreground: true,
  muted: true,
  subtle: true,
  border: true,
  borderStrong: true,
  ring: true,
  link: true,
  onPrimary: true,
  dangerText: true,
  placeholder: true,
};

/** 用途ごとの色 (ライト) */
const lightRoles: Record<keyof typeof roleKeys, string> = {
  background: "#fff",
  surface: p[50],
  surfaceHover: p[100],
  foreground: p[950],
  muted: p[800],
  subtle: p[600],
  border: p[200],
  borderStrong: p[300],
  ring: p[500],
  link: p[700],
  onPrimary: "#fff",
  dangerText: vars.color.danger[700],
  // NOTE: 入力済みの文字と区別できるよう、彩度を抑えたグレー寄りの色にする
  placeholder: "oklch(55% 0.02 310.05)",
};

/** 用途ごとの色 (ダーク) */
const darkRoles: Record<keyof typeof roleKeys, string> = {
  background: p[950],
  surface: "oklch(24% 0.1 310.05)",
  surfaceHover: "oklch(29% 0.11 310.05)",
  foreground: p[50],
  muted: p[200],
  subtle: p[300],
  border: "oklch(34% 0.1 310.05)",
  borderStrong: "oklch(42% 0.12 310.05)",
  ring: p[400],
  link: p[300],
  onPrimary: "#fff",
  // NOTE: 暗い背景でも読めるよう、danger[500] より明るい赤にする
  dangerText: "oklch(70.4% 0.191 22.216)",
  placeholder: "oklch(68% 0.03 310.05)",
};

createGlobalTheme(":root", vars, {
  color: {
    primary,
    success: {
      50: "oklch(98.2% 0.018 155.826)",
      100: "oklch(96.2% 0.044 156.743)",
      500: "oklch(72.3% 0.219 149.579)",
      600: "oklch(62.7% 0.194 149.214)",
      700: "oklch(52.7% 0.154 150.069)",
      800: "oklch(44.8% 0.119 151.328)",
    },
    info: {
      50: "oklch(97% 0.014 254.604)",
      100: "oklch(93.2% 0.032 255.585)",
      500: "oklch(62.3% 0.214 259.815)",
      600: "oklch(54.6% 0.245 262.881)",
      700: "oklch(48.8% 0.243 264.376)",
      800: "oklch(42.4% 0.199 265.638)",
    },
    caution: {
      50: "oklch(98.7% 0.022 95.277)",
      100: "oklch(96.2% 0.059 95.617)",
      500: "oklch(76.9% 0.188 70.08)",
      600: "oklch(66.6% 0.179 58.318)",
      700: "oklch(55.5% 0.163 48.998)",
      800: "oklch(47.3% 0.137 46.201)",
    },
    danger: {
      50: "oklch(97.1% 0.013 17.38)",
      100: "oklch(93.6% 0.032 17.717)",
      500: "oklch(63.7% 0.237 25.331)",
      600: "oklch(57.7% 0.245 27.325)",
      700: "oklch(50.5% 0.213 27.518)",
      800: "oklch(44.4% 0.177 26.899)",
    },
    ...lightRoles,
  },
  font: {
    sans: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", "Meiryo", ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji"',
    // NOTE: 見出しなどのアクセントに使う。Web フォントは読み込まず、システムのセリフ体・明朝体を使う
    serif:
      '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", ui-serif, serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  },
  fontSize: {
    xs: "0.75rem",
    sm: "0.875rem",
    base: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
    "2xl": "1.5rem",
    "3xl": "1.875rem",
    "4xl": "2.25rem",
  },
  fontWeight: {
    normal: "400",
    medium: "500",
    bold: "700",
  },
  lineHeight: {
    tight: "1.25",
    normal: "1.6",
    relaxed: "1.8",
  },
  // 余白は 4px 刻み (space(4) = 1rem)
  spacing: "0.25rem",
  radius: {
    sm: "0.25rem",
    md: "0.5rem",
    lg: "0.75rem",
    xl: "1rem",
    full: "9999px",
  },
  // 影はベースカラー (#210033 = rgb(33 0 51)) で色を付ける
  shadow: {
    xs: "0 1px 2px 0 rgb(33 0 51 / 0.06)",
    sm: "0 1px 3px 0 rgb(33 0 51 / 0.1), 0 1px 2px -1px rgb(33 0 51 / 0.1)",
    md: "0 4px 6px -1px rgb(33 0 51 / 0.1), 0 2px 4px -2px rgb(33 0 51 / 0.1)",
    lg: "0 10px 15px -3px rgb(33 0 51 / 0.1), 0 4px 6px -4px rgb(33 0 51 / 0.1)",
  },
});

/*
 * テーマの切り替え (用途ごとの色だけが切り替わる)
 * - 既定は OS の設定 (prefers-color-scheme) に従う
 * - <html> に data-theme="light" | "dark" を付けると、その値で上書きする
 */
const darkVars = Object.fromEntries(
  Object.entries(darkRoles).map(([key, value]) => [
    vars.color[key as keyof typeof roleKeys],
    value,
  ]),
);

globalStyle(":root", { colorScheme: "light dark" });
globalStyle(':root[data-theme="light"]', { colorScheme: "light" });
globalStyle(':root[data-theme="dark"]', { colorScheme: "dark", vars: darkVars });
globalStyle(':root:not([data-theme="light"])', {
  "@media": {
    "(prefers-color-scheme: dark)": { vars: darkVars },
  },
});
