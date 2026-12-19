import { createRemoteJWKSet, errors, jwtVerify } from "jose";

/** Access が admin へ付与する JWT のヘッダー */
export const ACCESS_JWT_HEADER = "Cf-Access-Jwt-Assertion";

/** 認証済みのユーザー */
export type AccessUser = {
  /** GitHub のログイン名 */
  login: string;
  email: string;
};

/** JWT が欠落・不正で、誰なのか確認できない (401) */
export class AccessUnauthorizedError extends Error {}

/** 誰なのかは確認できたが、許可されたアカウントではない (403) */
export class AccessForbiddenError extends Error {}

type AccessConfig = {
  teamDomain: string;
  aud: string;
  allowedGithubLogin: string;
};

type Identity = {
  /** GitHub IdP の場合は GitHub の数値アカウント ID */
  id?: unknown;
  idp?: { type?: unknown };
};

type CacheEntry = { user: AccessUser; expiresAt: number };

const MAX_CACHE_ENTRIES = 100;

// NOTE: JWKS / 認証結果は isolate 内で使い回す (JWKS の取得・get-identity・GitHub API の呼び出しを減らす)
const jwksByTeamDomain = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
const userByToken = new Map<string, CacheEntry>();

/** Access の検証に使う worker.vars */
type AccessEnv = {
  CF_ACCESS_TEAM_DOMAIN: string;
  CF_ACCESS_AUD: string;
  ALLOWED_GITHUB_LOGIN: string;
};

export const readAccessConfig = (env: AccessEnv): AccessConfig => {
  // NOTE: "<team>.cloudflareaccess.com" / "https://<team>.cloudflareaccess.com/" のどちらでも受け付ける
  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  const aud = env.CF_ACCESS_AUD.trim();
  const allowedGithubLogin = env.ALLOWED_GITHUB_LOGIN.trim();
  if (!teamDomain || !aud || !allowedGithubLogin) {
    // NOTE: 設定漏れは利用者の問題ではないため 500 とする (検証はせずに通すことはしない)
    throw new Error(
      "CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD / ALLOWED_GITHUB_LOGIN が設定されていません",
    );
  }
  return { teamDomain, aud, allowedGithubLogin };
};

/**
 * Access の JWT を検証し、ログインしたのが ALLOWED_GITHUB_LOGIN のアカウントかを確認する
 *
 * 1. CF_ACCESS_TEAM_DOMAIN の JWKS で署名を、CF_ACCESS_AUD で aud を検証する
 * 2. JWT には GitHub のログイン名が含まれないため、get-identity で GitHub の数値アカウント ID を取得する
 * 3. GitHub API でアカウント ID をログイン名に変換し、ALLOWED_GITHUB_LOGIN と照合する
 */
export const authenticate = async (
  token: string | undefined,
  config: AccessConfig,
): Promise<AccessUser> => {
  if (!token) {
    throw new AccessUnauthorizedError(`${ACCESS_JWT_HEADER} ヘッダーがありません`);
  }

  const cached = userByToken.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    assertAllowed(cached.user, config);
    return cached.user;
  }

  const issuer = `https://${config.teamDomain}`;
  let jwks = jwksByTeamDomain.get(config.teamDomain);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    jwksByTeamDomain.set(config.teamDomain, jwks);
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, jwks, {
      issuer,
      audience: config.aud,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    }));
  } catch (e) {
    if (e instanceof errors.JOSEError) {
      throw new AccessUnauthorizedError(`JWT の検証に失敗しました: ${e.code}`);
    }
    throw e;
  }

  const email = typeof payload.email === "string" ? payload.email : "";
  const githubId = await fetchGithubId(token, issuer);
  const login = await fetchGithubLogin(githubId);
  const user = { login, email };

  cacheUser(token, user, (payload.exp ?? 0) * 1000);
  assertAllowed(user, config);
  return user;
};

const assertAllowed = (user: AccessUser, config: AccessConfig) => {
  // NOTE: GitHub のログイン名は大文字・小文字を区別しない
  if (user.login.toLowerCase() !== config.allowedGithubLogin.toLowerCase()) {
    throw new AccessForbiddenError(`許可されていない GitHub アカウントです: ${user.login}`);
  }
};

const fetchGithubId = async (token: string, issuer: string): Promise<string> => {
  const res = await fetch(`${issuer}/cdn-cgi/access/get-identity`, {
    headers: { cookie: `CF_Authorization=${token}` },
  });
  if (!res.ok) {
    throw new AccessUnauthorizedError(`get-identity の取得に失敗しました: ${res.status}`);
  }
  const identity = (await res.json()) as Identity;
  if (identity.idp?.type !== "github") {
    throw new AccessForbiddenError("GitHub 以外の方法でログインしています");
  }
  const id = String(identity.id ?? "");
  if (!/^\d+$/.test(id)) {
    throw new AccessForbiddenError("GitHub のアカウント ID を取得できません");
  }
  return id;
};

const fetchGithubLogin = async (githubId: string): Promise<string> => {
  // NOTE: 未認証の GitHub API はレート制限があるため、失敗した場合は通さない (fail closed)
  const res = await fetch(`https://api.github.com/user/${githubId}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "portfolio-admin",
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!res.ok) {
    throw new AccessForbiddenError(`GitHub のログイン名を取得できません: ${res.status}`);
  }
  const { login } = (await res.json()) as { login?: unknown };
  if (typeof login !== "string" || !login) {
    throw new AccessForbiddenError("GitHub のログイン名を取得できません");
  }
  return login;
};

const cacheUser = (token: string, user: AccessUser, expiresAt: number) => {
  const now = Date.now();
  for (const [key, entry] of userByToken) {
    if (entry.expiresAt <= now) userByToken.delete(key);
  }
  if (userByToken.size >= MAX_CACHE_ENTRIES) {
    const oldest = userByToken.keys().next();
    if (!oldest.done) userByToken.delete(oldest.value);
  }
  userByToken.set(token, { user, expiresAt });
};
