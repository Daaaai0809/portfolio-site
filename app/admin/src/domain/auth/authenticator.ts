import type { AuthUser } from "./authUser";

/** ログインの基盤 (リクエストに付いた認証情報を検証する) */
export interface IAuthenticator {
  /**
   * 認証情報 (トークン) を検証し、ログインしたユーザーを返す
   * - 誰なのか確認できない: AuthenticationError を投げる
   * - 管理画面を使えるアカウントか確認できない (ログインの方法・アカウントの情報): AccountNotAllowedError を投げる
   * NOTE: 管理画面を使ってよいアカウントか (許可するログイン名との照合) は Usecase で確かめる
   */
  authenticate(token: string): Promise<AuthUser>;
}
