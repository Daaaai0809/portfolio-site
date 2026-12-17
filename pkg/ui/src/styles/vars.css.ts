import { createGlobalThemeContract } from "@vanilla-extract/css";

/**
 * デザイントークンの契約
 *
 * 値は theme.css.ts で :root に CSS 変数として定義する。スタイルからはこの vars を参照する。
 * 変数名はパスをケバブケースでつないだもの (例: vars.color.primary[500] → var(--color-primary-500),
 * vars.fontSize.lg → var(--font-size-lg))
 */
const scale = {
  50: null,
  100: null,
  200: null,
  300: null,
  400: null,
  500: null,
  600: null,
  700: null,
  800: null,
  900: null,
  950: null,
};

const semanticScale = {
  50: null,
  100: null,
  500: null,
  600: null,
  700: null,
  800: null,
};

const toKebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export const vars = createGlobalThemeContract(
  {
    color: {
      // カラースケール・セマンティックカラー (テーマによらず固定)
      primary: scale,
      success: semanticScale,
      info: semanticScale,
      caution: semanticScale,
      danger: semanticScale,
      // 用途ごとの色 (ライト / ダークで切り替わる)
      background: null,
      surface: null,
      surfaceHover: null,
      foreground: null,
      muted: null,
      subtle: null,
      border: null,
      borderStrong: null,
      ring: null,
      link: null,
      onPrimary: null,
      dangerText: null,
      placeholder: null,
    },
    font: {
      sans: null,
      serif: null,
      mono: null,
    },
    fontSize: {
      xs: null,
      sm: null,
      base: null,
      lg: null,
      xl: null,
      "2xl": null,
      "3xl": null,
      "4xl": null,
    },
    fontWeight: {
      normal: null,
      medium: null,
      bold: null,
    },
    lineHeight: {
      tight: null,
      normal: null,
      relaxed: null,
    },
    spacing: null,
    radius: {
      sm: null,
      md: null,
      lg: null,
      xl: null,
      full: null,
    },
    shadow: {
      xs: null,
      sm: null,
      md: null,
      lg: null,
    },
  },
  (_value, path) => path.map(toKebab).join("-"),
);
