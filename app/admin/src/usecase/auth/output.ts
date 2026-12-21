import type { AuthUser } from "../../domain/auth/authUser";

/** ログインしたユーザー (middleware からページに渡すプレーンなオブジェクト) */
export type AuthUserOutput = {
  /** GitHub のログイン名 */
  login: string;
  email: string;
};

/** ログインしたユーザーを Output (プレーンなオブジェクト) にする */
export const toOutput = (user: AuthUser): AuthUserOutput => ({
  login: user.login,
  email: user.email,
});
