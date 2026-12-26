import * as styles from "../../../styles/site-header.css";
import { ThemeToggle } from "../theme-toggle/theme-toggle";
import { MobileMenu } from "./mobile-menu";
import { SiteLogo } from "./site-logo";
import { SITE_MENU_ITEMS } from "./site-menu-items";

export type SiteHeaderProps = {
  className?: string;
};

/**
 * 公開サイトの全ページ共通のヘッダーメニュー
 *
 * - 左端にメインアイコン (Home へのリンク)、右に About・Blog・Products のテキストリンク、その右端にテーマの切り替え
 * - 画面の上部に固定し、常に最前面に表示する。幅は Home のセクションの中身と同じ
 * - 狭い画面 (37.5rem 以下) ではヘッダーを表示せず、ハンバーガーアイコンから開くメニュー (MobileMenu) に切り替える (CSS)
 * - リンクは通常の <a> にする (island のページ間の移動は新しいドキュメントの読み込みになるため)
 * - island にしない (pages/layout.tsx で静的に描画する)。テーマの切り替えは <head> のインラインスクリプトが行う (lib/theme.ts)
 */
export const SiteHeader = ({ className }: SiteHeaderProps) => (
  <>
    <header className={[styles.header, className].filter(Boolean).join(" ")}>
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
        <div className={styles.themeToggle}>
          <ThemeToggle />
        </div>
      </nav>
    </header>
    <MobileMenu />
  </>
);
