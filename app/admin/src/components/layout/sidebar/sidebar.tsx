import type { ComponentType, ReactNode } from "react";
import * as styles from "../../../styles/layout.css";

/** サイドバーに並べる管理項目。href が無い項目は未実装 (「準備中」として表示する) */
export const NAV_ITEMS: readonly { label: string; href?: string }[] = [
  { label: "ホーム", href: "/" },
  { label: "経歴", href: "/careers" },
  { label: "ブログ", href: "/blogs" },
  { label: "タグ", href: "/tags" },
  { label: "Product", href: "/products" },
  { label: "使用技術", href: "/technologies" },
];

/** path が項目のページ (またはその配下) か */
const isCurrent = (href: string, path: string): boolean =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

/** ナビゲーションのリンクの部品 (アプリでは Void の Link、Storybook では <a>) */
export type NavLinkComponent = ComponentType<{
  href: string;
  className?: string;
  "aria-current"?: "page";
  children: ReactNode;
}>;

const PlainLink: NavLinkComponent = (props) => <a {...props} />;

export type SidebarProps = {
  /** 表示中のページのパス (現在のページの項目を強調する) */
  currentPath: string;
  /** ログイン中の GitHub アカウント */
  login?: string;
  /** ページ内の遷移に使うリンク。省略時は <a> (ページ全体を読み込み直す) */
  linkComponent?: NavLinkComponent;
};

/** admin の全ページ共通のサイドバー (管理項目のナビゲーションとログイン中のアカウント) */
export const Sidebar = ({ currentPath, login, linkComponent: Link = PlainLink }: SidebarProps) => (
  <aside className={styles.sidebar}>
    <Link className={styles.brand} href="/">
      Portfolio Admin
    </Link>
    <nav aria-label="管理項目">
      <ul className={styles.navList}>
        {NAV_ITEMS.map(({ label, href }) => (
          <li key={label}>
            {href ? (
              <Link
                className={styles.navLink}
                href={href}
                aria-current={isCurrent(href, currentPath) ? "page" : undefined}
              >
                {label}
              </Link>
            ) : (
              <span className={styles.navDisabled} aria-disabled="true">
                {label}
                <span className={styles.navBadge}>準備中</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
    {login ? (
      <div className={styles.account}>
        <span>{login} でログイン中</span>
        {/* NOTE: Access のセッションを破棄する */}
        <a className={styles.logout} href="/cdn-cgi/access/logout">
          ログアウト
        </a>
      </div>
    ) : null}
  </aside>
);
