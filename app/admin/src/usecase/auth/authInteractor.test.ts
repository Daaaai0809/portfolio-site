import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import type { IAuthenticator } from "../../domain/auth/authenticator";
import { AccountNotAllowedError, AuthenticationError, AuthUser } from "../../domain/auth/authUser";
import { AuthInteractor } from "./authInteractor";

// NOTE: 認証の基盤 (Access の JWT・GitHub API) はモックにし、結果の振り分けと許可するアカウントの照合を確かめる
const setup = (authenticate: IAuthenticator["authenticate"]) => {
  const tokens: string[] = [];
  const authenticator: IAuthenticator = {
    authenticate: async (token) => {
      tokens.push(token);
      return authenticate(token);
    },
  };
  return { interactor: new AuthInteractor(authenticator, "Daaaai0809"), tokens };
};

const user = (login: string) => new AuthUser({ login, email: `${login}@example.com` });

describe("AuthInteractor.authenticate", () => {
  test("許可されたアカウントならユーザーを返す (ログイン名の大文字・小文字は区別しない)", async () => {
    const { interactor } = setup(async () => user("daaaai0809"));
    expect(await interactor.authenticate("jwt")).toEqual({
      ok: true,
      data: { login: "daaaai0809", email: "daaaai0809@example.com" },
    });
  });

  test("トークンがなければ検証せずに UNAUTHORIZED", async () => {
    const { interactor, tokens } = setup(async () => user("Daaaai0809"));
    const result = await interactor.authenticate(undefined);
    expect(!result.ok && result.error.code).toBe("UNAUTHORIZED");
    expect(tokens).toEqual([]);
  });

  test("検証に失敗 (AuthenticationError) したら UNAUTHORIZED", async () => {
    const { interactor } = setup(async () => {
      throw new AuthenticationError("JWT の検証に失敗しました");
    });
    const result = await interactor.authenticate("jwt");
    expect(!result.ok && result.error).toMatchObject({
      code: "UNAUTHORIZED",
      message: "JWT の検証に失敗しました",
    });
  });

  test("アカウントを確認できない (AccountNotAllowedError) なら FORBIDDEN", async () => {
    const { interactor } = setup(async () => {
      throw new AccountNotAllowedError("GitHub 以外の方法でログインしています");
    });
    const result = await interactor.authenticate("jwt");
    expect(!result.ok && result.error.code).toBe("FORBIDDEN");
  });

  test("許可されていないアカウントなら FORBIDDEN", async () => {
    const { interactor } = setup(async () => user("someone"));
    const result = await interactor.authenticate("jwt");
    expect(!result.ok && result.error.code).toBe("FORBIDDEN");
  });

  test("想定外の例外 (JWKS を取得できない等) はそのまま投げる", async () => {
    const { interactor } = setup(async () => {
      throw new Error("network");
    });
    await expect(interactor.authenticate("jwt")).rejects.toThrow("network");
  });
});
