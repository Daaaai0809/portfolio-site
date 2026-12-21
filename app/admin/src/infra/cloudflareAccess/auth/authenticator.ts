import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../../di/tokens";
import type { IAuthenticator } from "../../../domain/auth/authenticator";
import {
  AccountNotAllowedError,
  AuthenticationError,
  AuthUser,
} from "../../../domain/auth/authUser";
import { fetchGithubLogin } from "../../github/user";
import type { AccessConfig } from "./accessConfig";

type Identity = {
  /** GitHub IdP の場合は GitHub の数値アカウント ID */
  id?: unknown;
  idp?: { type?: unknown };
};

type CacheEntry = { user: AuthUser; expiresAt: number };

const MAX_CACHE_ENTRIES = 100;

// NOTE: JWKS / 認証結果は isolate 内で使い回す (JWKS の取得・get-identity・GitHub API の呼び出しを減らす)
const jwksByTeamDomain = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
const userByToken = new Map<string, CacheEntry>();

/**
 * Cloudflare Access が付与する JWT (Cf-Access-Jwt-Assertion) を検証する
 *
 * 1. CF_ACCESS_TEAM_DOMAIN の JWKS で署名を、CF_ACCESS_AUD で aud を検証する
 * 2. JWT には GitHub のログイン名が含まれないため、get-identity で GitHub の数値アカウント ID を取得する
 * 3. GitHub API (GITHUB_TOKEN を付ける) でアカウント ID をログイン名に変換する
 */
@injectable()
export class AccessAuthenticator implements IAuthenticator {
  constructor(
    @inject(TOKENS.ACCESS_CONFIG) private readonly config: AccessConfig,
    /** GitHub API に付けるトークン */
    @inject(TOKENS.GITHUB_TOKEN) private readonly githubToken: string,
  ) {}

  async authenticate(token: string): Promise<AuthUser> {
    const cached = userByToken.get(token);
    if (cached && cached.expiresAt > Date.now()) return cached.user;

    const issuer = `https://${this.config.teamDomain}`;
    let jwks = jwksByTeamDomain.get(this.config.teamDomain);
    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
      jwksByTeamDomain.set(this.config.teamDomain, jwks);
    }

    let payload;
    try {
      ({ payload } = await jwtVerify(token, jwks, {
        issuer,
        audience: this.config.aud,
        algorithms: ["RS256"],
        requiredClaims: ["exp"],
      }));
    } catch (e) {
      if (e instanceof errors.JOSEError) {
        throw new AuthenticationError(`JWT の検証に失敗しました: ${e.code}`);
      }
      throw e;
    }

    const email = typeof payload.email === "string" ? payload.email : "";
    const githubId = await fetchGithubId(token, issuer);
    const login = await fetchGithubLogin(githubId, this.githubToken);
    const user = new AuthUser({ login, email });

    cacheUser(token, user, (payload.exp ?? 0) * 1000);
    return user;
  }
}

const fetchGithubId = async (token: string, issuer: string): Promise<string> => {
  const res = await fetch(`${issuer}/cdn-cgi/access/get-identity`, {
    headers: { cookie: `CF_Authorization=${token}` },
  });
  if (!res.ok) {
    throw new AuthenticationError(`get-identity の取得に失敗しました: ${res.status}`);
  }
  const identity = (await res.json()) as Identity;
  if (identity.idp?.type !== "github") {
    throw new AccountNotAllowedError("GitHub 以外の方法でログインしています");
  }
  const id = String(identity.id ?? "");
  if (!/^\d+$/.test(id)) {
    throw new AccountNotAllowedError("GitHub のアカウント ID を取得できません");
  }
  return id;
};

const cacheUser = (token: string, user: AuthUser, expiresAt: number) => {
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
