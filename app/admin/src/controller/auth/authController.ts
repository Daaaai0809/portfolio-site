import type { Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type { AuthUserOutput, IAuthInteractor } from "../../usecase/auth/authInteractor";
import { BaseController } from "../baseController";

/** Cloudflare Access が admin へ付与する JWT のヘッダー */
export const AUTH_TOKEN_HEADER = "Cf-Access-Jwt-Assertion";

/** ログインの確認の入り口。middleware (01.access.ts) から呼び出す */
@injectable()
export class AuthController extends BaseController {
  constructor(@inject(TOKENS.AUTH_INTERACTOR) private readonly interactor: IAuthInteractor) {
    super();
  }

  /** リクエストのヘッダー (AUTH_TOKEN_HEADER) の JWT を検証する */
  authenticate(token: string | undefined): Promise<Result<AuthUserOutput>> {
    return this.valid(() => this.interactor.authenticate(token));
  }
}
