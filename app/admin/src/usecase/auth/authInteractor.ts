import { appError, err, ok, type Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { IAuthenticator } from "../../domain/auth/authenticator";
import { AccountNotAllowedError, AuthenticationError } from "../../domain/auth/authUser";

// ---- Input / Output (Controller から参照する) ----

/** ログインしたユーザー (middleware からページに渡すプレーンなオブジェクト) */
export type AuthUserOutput = {
  /** GitHub のログイン名 */
  login: string;
  email: string;
};

export interface IAuthInteractor {
  /**
   * リクエストの認証情報 (トークン) を検証し、管理画面を使ってよいアカウントか確かめる
   * - トークンがない・検証に失敗した: UNAUTHORIZED
   * - 許可されたアカウント (ALLOWED_GITHUB_LOGIN) ではない・確認できない: FORBIDDEN
   * エラーのメッセージは原因 (ログに出す内容) で、利用者には表示しない
   */
  authenticate(token: string | undefined): Promise<Result<AuthUserOutput>>;
}

@injectable()
export class AuthInteractor implements IAuthInteractor {
  constructor(
    @inject(TOKENS.AUTHENTICATOR) private readonly authenticator: IAuthenticator,
    /** 管理画面を使ってよいアカウントのログイン名 */
    @inject(TOKENS.ALLOWED_LOGIN) private readonly allowedLogin: string,
  ) {}

  async authenticate(token: string | undefined): Promise<Result<AuthUserOutput>> {
    if (!token) return err(appError("UNAUTHORIZED", "認証情報 (JWT) がありません"));

    let user;
    try {
      user = await this.authenticator.authenticate(token);
    } catch (e) {
      if (e instanceof AuthenticationError) return err(appError("UNAUTHORIZED", e.message));
      if (e instanceof AccountNotAllowedError) return err(appError("FORBIDDEN", e.message));
      throw e;
    }

    if (!user.hasLogin(this.allowedLogin)) {
      return err(appError("FORBIDDEN", `許可されていない GitHub アカウントです: ${user.login}`));
    }
    return ok({ login: user.login, email: user.email });
  }
}
