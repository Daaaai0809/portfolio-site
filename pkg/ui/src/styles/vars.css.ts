import { createGlobalThemeContract } from "@vanilla-extract/css";

/**
 * vanilla-extract から参照するデザイントークン
 *
 * 値は theme.css (Tailwind v4 の @theme) にだけ定義し、ここでは同じ名前の CSS 変数を参照する契約だけを定義する。
 * 例: vars.color.primary[500] → var(--color-primary-500)
 *
 * theme.css は @theme static で全トークンを :root に出力するため、Tailwind のクラスで使っていないトークンも参照できる。
 * 用途ごとの色 (vars.color.background など) は theme.css の light-dark() でテーマに応じて切り替わる。
 * トークンを追加・削除したら theme.css とこのファイルの両方を更新する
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

export const vars = createGlobalThemeContract(
  {
    color: {
      primary: scale,
      success: semanticScale,
      info: semanticScale,
      caution: semanticScale,
      danger: semanticScale,
      background: null,
      surface: null,
      "surface-hover": null,
      foreground: null,
      muted: null,
      subtle: null,
      border: null,
      "border-strong": null,
      ring: null,
      link: null,
    },
    font: {
      sans: null,
      mono: null,
    },
    spacing: null,
    radius: {
      sm: null,
      md: null,
      lg: null,
      xl: null,
    },
    shadow: {
      xs: null,
      sm: null,
      md: null,
      lg: null,
    },
  },
  (_value, path) => path.join("-"),
);
