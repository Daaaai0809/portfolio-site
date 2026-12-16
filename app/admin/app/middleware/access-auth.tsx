import { createMiddleware } from "hono/factory";
import {
  ACCESS_JWT_HEADER,
  AccessForbiddenError,
  AccessUnauthorizedError,
  authenticate,
  readAccessConfig,
  type AccessUser,
} from "../lib/access";

declare module "hono" {
  interface ContextVariableMap {
    /** Access でログインしたユーザー (accessAuth を通過したルートでのみ設定される) */
    accessUser: AccessUser;
  }
}

/**
 * admin の全ルートで Cloudflare Access の JWT (Cf-Access-Jwt-Assertion) を検証する
 *
 * - ヘッダーがない・検証に失敗した: 401
 * - ALLOWED_GITHUB_LOGIN 以外のアカウント: 403
 * - ローカル開発 (Vite の dev サーバー) のみ検証をスキップし、ALLOWED_GITHUB_LOGIN でログインしたものとして扱う。
 *   import.meta.env.DEV はビルド時に false に置き換わるため、ビルドした Worker (dev / production 環境、
 *   wrangler dev による preview) では必ず検証する
 */
export const accessAuth = createMiddleware(async (c, next) => {
  if (import.meta.env.DEV) {
    c.set("accessUser", { login: c.env.ALLOWED_GITHUB_LOGIN, email: "dev@localhost" });
    await next();
    return;
  }

  try {
    const user = await authenticate(c.req.header(ACCESS_JWT_HEADER), readAccessConfig(c.env));
    c.set("accessUser", user);
  } catch (e) {
    if (e instanceof AccessUnauthorizedError) {
      console.warn(e.message);
      c.status(401);
      return c.render(
        <AuthErrorPage
          title="401 Unauthorized"
          message="ログインを確認できませんでした。もう一度ログインしてください。"
        />,
      );
    }
    if (e instanceof AccessForbiddenError) {
      console.warn(e.message);
      c.status(403);
      return c.render(
        <AuthErrorPage
          title="403 Forbidden"
          message="このアカウントには管理画面へのアクセス権がありません。"
        />,
      );
    }
    throw e;
  }
  await next();
});

const AuthErrorPage = ({ title, message }: { title: string; message: string }) => (
  <main class="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
    <title>{title}</title>
    <h1 class="text-3xl font-bold">{title}</h1>
    <p>{message}</p>
    {/* NOTE: Access のセッションを破棄して別のアカウントでログインし直せるようにする */}
    <a class="underline" href="/cdn-cgi/access/logout">
      ログアウト
    </a>
  </main>
);
