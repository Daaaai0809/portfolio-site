import "@portfolio/ui/styles";
import type { ReactNode } from "react";
import { SiteHeader } from "../src/components/layout/site-header/site-header";
import * as styles from "../src/styles/layout.css";

/**
 * 公開サイトの全ページ共通のレイアウト (ヘッダーメニュー + 本文)
 * NOTE: island のページでもレイアウトは使える (静的な HTML として描画される)。ヘッダーは状態を持たないため island にしない
 */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className={styles.content}>{children}</div>
    </>
  );
}
