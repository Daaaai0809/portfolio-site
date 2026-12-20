/** Cloudflare Access の検証の設定 */
export type AccessConfig = {
  teamDomain: string;
  aud: string;
  /** 管理画面を使ってよい GitHub のログイン名 */
  allowedGithubLogin: string;
};

/** Access の検証に使う worker.vars */
export type AccessEnv = {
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
