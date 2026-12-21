/** GitHub API の呼び出しに使う secret */
export type GithubEnv = {
  GITHUB_TOKEN?: string;
};

/**
 * GitHub API に付けるトークンを読む
 * NOTE: 未設定は利用者の問題ではないため例外 (500) にする。未認証で呼ぶとレート制限ですぐ 403 になるため、未認証には戻さない
 */
export const readGithubToken = (env: GithubEnv): string => {
  const token = env.GITHUB_TOKEN?.trim() ?? "";
  if (!token) throw new Error("GITHUB_TOKEN が設定されていません");
  return token;
};
