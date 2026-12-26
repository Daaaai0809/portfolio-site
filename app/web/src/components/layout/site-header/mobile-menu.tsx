import { SITE_MENU_ID } from "../../../lib/site-menu";
import * as styles from "../../../styles/mobile-menu.css";
import { ThemeToggle } from "../theme-toggle/theme-toggle";
import { SiteLogo } from "./site-logo";
import { SITE_MENU_ITEMS } from "./site-menu-items";

/**
 * モバイル版のヘッダーメニュー (狭い画面でだけ表示する)
 *
 * - 画面の右上に固定したハンバーガーアイコンを押すと、左からメニューがスライドインし、アイコンが「×」に変わる
 * - 「×」・背景・リンクのいずれかを押すか、Esc で閉じる
 * - 開閉は Popover API で行い、React の状態は使わない (静的な HTML として描画されるため。lib/site-menu.ts)。
 *   開閉の状態 (aria-expanded に当たる情報) は、popovertarget を付けたボタンにブラウザが付ける
 */
export const MobileMenu = () => (
  <div className={styles.root}>
    {/*
     * NOTE: 背景。::backdrop はアイコンより手前に描画され「×」も霞むため、アイコンの背面に置く要素で霞ませる。
     *       iOS Safari には、操作できない要素を押しても popover が閉じない版があるため、閉じるボタンにする。
     *       キーボード・スクリーンリーダーではアイコンのボタンと Esc で閉じられるため、対象から外す
     */}
    <button
      type="button"
      className={styles.backdrop}
      popoverTarget={SITE_MENU_ID}
      popoverTargetAction="hide"
      tabIndex={-1}
      aria-hidden="true"
    />
    <button
      type="button"
      className={styles.menuButton}
      popoverTarget={SITE_MENU_ID}
      aria-label="メニュー"
    >
      <span className={styles.icon} aria-hidden="true">
        <span className={styles.lineTop} />
        <span className={styles.lineMiddle} />
        <span className={styles.lineBottom} />
      </span>
    </button>
    <div id={SITE_MENU_ID} popover="auto" className={styles.menu}>
      <a href="/" className={styles.logoLink} aria-label="Daaaai0809 Portfolio (Home)">
        <SiteLogo className={styles.logo} />
      </a>
      <nav className={styles.nav} aria-label="メインメニュー">
        <ul className={styles.navList}>
          {SITE_MENU_ITEMS.map((item) => (
            <li key={item.href}>
              <a href={item.href} className={styles.navLink}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <ThemeToggle />
      <small className={styles.copyright}>
        ©︎Daaaai0809
        <br />
        2026
      </small>
    </div>
  </div>
);
