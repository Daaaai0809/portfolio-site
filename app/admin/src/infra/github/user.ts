import { AccountNotAllowedError } from "../../domain/auth/authUser";

/**
 * GitHub の数値アカウント ID からログイン名を取得する
 * NOTE: 未認証の GitHub API は IP ごとのレート制限 (60 回 / 時) があり、Workers の共有 IP ではすぐ上限に達するため、
 *       トークンを付けて呼ぶ (5000 回 / 時)。失敗した場合は通さない (fail closed)
 */
export const fetchGithubLogin = async (githubId: string, token: string): Promise<string> => {
  const res = await fetch(`https://api.github.com/user/${githubId}`, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "user-agent": "portfolio-admin",
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!res.ok) {
    throw new AccountNotAllowedError(`GitHub のログイン名を取得できません: ${res.status}`);
  }
  const { login } = (await res.json()) as { login?: unknown };
  if (typeof login !== "string" || !login) {
    throw new AccountNotAllowedError("GitHub のログイン名を取得できません");
  }
  return login;
};
