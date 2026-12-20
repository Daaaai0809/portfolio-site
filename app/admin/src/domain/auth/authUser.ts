/** 認証済みのユーザーを組み立てる値 (認証の基盤が確認した値から作る) */
export type AuthUserProps = {
  /** ログインに使ったアカウントのログイン名 (GitHub のログイン名) */
  login: string;
  email: string;
};

/** 管理画面にログインしたユーザー */
export class AuthUser {
  readonly #login: string;
  readonly #email: string;

  constructor(props: AuthUserProps) {
    this.#login = props.login;
    this.#email = props.email;
  }

  get login(): string {
    return this.#login;
  }

  get email(): string {
    return this.#email;
  }

  /** ログイン名が一致するか。NOTE: GitHub のログイン名は大文字・小文字を区別しない */
  hasLogin(login: string): boolean {
    return this.#login.toLowerCase() === login.toLowerCase();
  }
}

/** 認証情報が欠落・不正で、誰なのか確認できない (401) */
export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}

/** 認証情報は正しいが、管理画面を使えるアカウントか確認できない (403) */
export class AccountNotAllowedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountNotAllowedError";
  }
}
