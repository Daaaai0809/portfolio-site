import { Stylesheet } from "@portfolio/ui/stylesheet";
import { jsxRenderer } from "hono/jsx-renderer";
import { Script } from "honox/server";
import { Sidebar } from "../components/layout/sidebar";
import * as styles from "../styles/layout.css";

export default jsxRenderer(({ children }, c) => {
  // NOTE: 認証エラーのページ (accessAuth で弾いたとき) はログイン中のアカウントが無いため、サイドバーを出さない
  const user = c.get("accessUser");
  return (
    <html lang="ja">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/favicon.ico" />
        <Stylesheet entry="/app/style.ts" />
        <Script src="/app/client.ts" async />
      </head>
      <body>
        {user ? (
          <div class={styles.layout}>
            <Sidebar currentPath={c.req.path} login={user.login} />
            <main class={styles.main}>{children}</main>
          </div>
        ) : (
          children
        )}
      </body>
    </html>
  );
});
