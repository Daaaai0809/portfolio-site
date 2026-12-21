import { defineEnv, string } from "void/env";

/**
 * admin の secret (`bun run void:dev secret put <NAME>` / `bun run void:prod secret put <NAME>` で登録する)
 * NOTE: ローカル開発 (Vite の dev サーバー) は Access の検証をスキップするため使わない。
 *       ローカルで .env を用意しなくても起動できるよう optional にし、検証で使うときに未設定なら例外にする (検証せずに通さない)
 */
export default defineEnv({
  /** GitHub API (ログイン名の取得) に付けるトークン。未認証の API はレート制限 (60 回 / 時 / IP) にすぐ達するため */
  GITHUB_TOKEN: string().optional(),
});
