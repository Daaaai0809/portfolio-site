import { Toggle } from "@portfolio/ui/components";
import { THEME_TOGGLE_ATTR } from "../../../lib/theme";
import * as styles from "../../../styles/theme-toggle.css";

export type ThemeToggleProps = {
  className?: string;
};

/** アイコンの共通の属性 (線で描く 24 x 24 のアイコン) */
const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** 太陽 (Light) と月 (Dark) のアイコン。表示の切り替えとアニメーションは CSS (トグルの checked) で行う */
const ThemeIcon = () => (
  <span className={styles.iconBox}>
    <svg className={styles.sun} {...iconProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
    <svg className={styles.moon} {...iconProps}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  </span>
);

/**
 * Light / Dark のテーマを切り替えるトグル (ヘッダーメニューの右端に置く)
 *
 * - ON = Dark / OFF = Light。切り替えると <html> の data-theme を変え、選んだ値を保存する
 * - スイッチの左に、Light のときは太陽、Dark のときは月のアイコンを表示する (回転・縮小・フェードで入れ替える)
 * - 切り替えるまではデバイスの設定に従う。その間にデバイスの設定が変わったら、トグルの状態も合わせる
 *
 * NOTE: 状態の反映・切り替えは <head> のインラインスクリプト (lib/theme.ts の THEME_SCRIPT) が
 *       data-theme-toggle の付いた input に対して行う。このコンポーネント自体は状態を持たず、静的な HTML として描画する
 *       (ヘッダーは layout で静的に描画され、island にしてもハイドレーションされないため)
 */
export const ThemeToggle = ({ className }: ThemeToggleProps) => (
  <Toggle
    className={className}
    size="sm"
    labelPosition="start"
    {...{ [THEME_TOGGLE_ATTR]: "" }}
    label={
      <>
        <ThemeIcon />
        <span className={styles.visuallyHidden}>ダークモード</span>
      </>
    }
  />
);
