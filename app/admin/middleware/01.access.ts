import { defineMiddleware } from "void";
import { AUTH_TOKEN_HEADER } from "../src/controller/auth/authController";
import { authController } from "../src/di/container";
import { HttpError } from "../src/lib/http-error";
import type { AuthUserOutput } from "../src/usecase/auth/authInteractor";

declare module "void" {
  interface CloudContextVariables {
    /** Access でログインしたユーザー (Void の内部エンドポイント以外のすべてのリクエストで設定される) */
    accessUser: AuthUserOutput;
    /** ページ (レイアウト) に渡すデータ (useShared で読む)。ログインを確認できたときだけ設定する */
    shared: { login: string } | undefined;
  }
}

/** Void の内部エンドポイント (deploy 時のマイグレーションなど。Void 自身のトークンで保護されている) */
const isVoidInternalPath = (path: string) => path === "/__void" || path.startsWith("/__void/");

/**
 * Vite のビルド成果物 (クライアントの JS / CSS) と favicon。Void は静的ファイルも Worker を通す (run_worker_first) ため、
 * 検証すると 401 / 403 の画面の CSS まで 401 になる。データを含まず、本番ではエッジの Access も保護しているため検証しない
 */
const isPublicAssetPath = (path: string) => path.startsWith("/assets/") || path === "/favicon.ico";

/**
 * admin の全リクエストで Cloudflare Access の JWT (Cf-Access-Jwt-Assertion) を検証する (検証は AuthController に任せる)
 *
 * - ヘッダーがない・検証に失敗した: 401
 * - ALLOWED_GITHUB_LOGIN 以外のアカウント: 403
 *   (ページへのリクエストでは pages/_error.tsx が描画される)
 * - ローカル開発 (Vite の dev サーバー) のみ検証をスキップし、ALLOWED_GITHUB_LOGIN でログインしたものとして扱う。
 *   import.meta.env.DEV はビルド時に false に置き換わるため、ビルドした Worker (dev / production 環境、
 *   vite preview) では必ず検証する
 * - Void の内部エンドポイント (/__void) は、Void の basicAuth() と同じく対象外にする
 * - Vite のビルド成果物 (/assets/*) と /favicon.ico は対象外にする
 */
export default defineMiddleware(async (c, next) => {
  if (isVoidInternalPath(c.req.path) || isPublicAssetPath(c.req.path)) {
    await next();
    return;
  }

  if (import.meta.env.DEV) {
    c.set("accessUser", { login: c.env.ALLOWED_GITHUB_LOGIN, email: "dev@localhost" });
    c.set("shared", { login: c.env.ALLOWED_GITHUB_LOGIN });
    await next();
    return;
  }

  const result = await authController(c.env).authenticate(c.req.header(AUTH_TOKEN_HEADER));
  if (!result.ok) {
    switch (result.error.code) {
      case "UNAUTHORIZED":
        console.warn(result.error.message);
        throw new HttpError(401, "ログインを確認できませんでした。もう一度ログインしてください。");
      case "FORBIDDEN":
        console.warn(result.error.message);
        throw new HttpError(403, "このアカウントには管理画面へのアクセス権がありません。");
      default:
        // NOTE: 想定外のエラー (JWKS を取得できない等) は 500 にする (検証せずに通さない)
        throw new Error(result.error.message);
    }
  }
  c.set("accessUser", result.data);
  c.set("shared", { login: result.data.login });
  await next();
});
