import "@portfolio/ui/styles";
import { Link, useRouter, useShared } from "@void/react";
import type { ReactNode } from "react";
import { Sidebar } from "../src/components/layout/sidebar/sidebar";
import * as styles from "../src/styles/layout.css";

/**
 * admin の全ページ共通のレイアウト (サイドバー + 本文)
 * NOTE: ログインを確認できなかったリクエスト (401 / 403 のエラーページ) では shared が無いため、サイドバーを出さない
 */
export default function Layout({ children }: { children: ReactNode }) {
  const shared = useShared();
  const router = useRouter();
  if (!shared) return <>{children}</>;
  return (
    <div className={styles.layout}>
      <Sidebar currentPath={router.path} login={shared.login} linkComponent={Link} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
