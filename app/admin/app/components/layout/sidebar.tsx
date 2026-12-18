import * as styles from "../../styles/layout.css";

/** サイドバーに並べる管理項目。href が無い項目は未実装 (「準備中」として表示する) */
export const NAV_ITEMS: readonly { label: string; href?: string }[] = [
  { label: "ホーム", href: "/" },
  { label: "経歴", href: "/careers" },
  { label: "ブログ" },
  { label: "タグ" },
  { label: "Product" },
  { label: "使用技術" },
];

/** path が項目のページ (またはその配下) か */
const isCurrent = (href: string, path: string): boolean =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

export type SidebarProps = {
  /** 表示中のページのパス (現在のページの項目を強調する) */
  currentPath: string;
  /** ログイン中の GitHub アカウント */
  login?: string;
};

/** admin の全ページ共通のサイドバー (管理項目のナビゲーションとログイン中のアカウント) */
export const Sidebar = ({ currentPath, login }: SidebarProps) => (
  <aside class={styles.sidebar}>
    <a class={styles.brand} href="/">
      Portfolio Admin
    </a>
    <nav aria-label="管理項目">
      <ul class={styles.navList}>
        {NAV_ITEMS.map(({ label, href }) => (
          <li>
            {href ? (
              <a
                class={styles.navLink}
                href={href}
                aria-current={isCurrent(href, currentPath) ? "page" : undefined}
              >
                {label}
              </a>
            ) : (
              <span class={styles.navDisabled} aria-disabled="true">
                {label}
                <span class={styles.navBadge}>準備中</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
    {login ? (
      <div class={styles.account}>
        <span>{login} でログイン中</span>
        {/* NOTE: Access のセッションを破棄する */}
        <a class={styles.logout} href="/cdn-cgi/access/logout">
          ログアウト
        </a>
      </div>
    ) : null}
  </aside>
);
