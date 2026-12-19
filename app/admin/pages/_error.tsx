import "@portfolio/ui/styles";
import type { ErrorPageProps } from "@void/react";
import { errorTitle } from "../src/lib/error-title";
import * as styles from "../src/styles/auth-error.css";

/** Access の middleware (middleware/01.access.ts) が 401 / 403 にしたリクエストで、ログインし直すための画面を出す */
const isAuthError = (status: number) => status === 401 || status === 403;

export default function ErrorPage({ error }: ErrorPageProps) {
  if (!isAuthError(error.status)) {
    // NOTE: エラーの詳細はサーバーのログに残し、画面には出さない
    return <p>Internal Server Error</p>;
  }
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>{errorTitle(error.status)}</h1>
      <p>{error.message}</p>
      {/* NOTE: Access のセッションを破棄して別のアカウントでログインし直せるようにする */}
      <a className={styles.link} href="/cdn-cgi/access/logout">
        ログアウト
      </a>
    </main>
  );
}
