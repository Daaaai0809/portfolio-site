/**
 * 変更されたファイルから、deploy するアプリ (web / admin) を判定する。deploy のワークフロー (.github/workflows/deploy.yml) から使う。
 *
 * 使い方: bun pkg/void-config/src/deploy-targets.ts <起点の SHA (最後に成功した deploy。空なら両方を deploy)> <deploy するコミットの SHA>
 *   GITHUB_OUTPUT があれば web=true|false / admin=true|false を書き出す
 */
import { appendFileSync } from "node:fs";

export type App = "web" | "admin";

/** 両方のアプリに影響するファイル (依存関係・ワークフロー・deploy の仕組み) */
const SHARED = ["package.json", "bun.lock", ".github/workflows/deploy.yml"];

/** アプリごとに監視するディレクトリ。そのアプリと、依存する workspace のパッケージ */
export const WATCH: Record<App, string[]> = {
  web: ["app/web/", "pkg/db/", "pkg/schema/", "pkg/ui/", "pkg/markdown/", "pkg/void-config/"],
  // NOTE: admin は web の AdminService を型としてしか import しないため、app/web/ は監視しない
  admin: ["app/admin/", "pkg/schema/", "pkg/ui/", "pkg/void-config/"],
};

/** Worker の中身に影響しないファイル (Storybook・テスト・ドキュメント) */
const IGNORED = [/\.stories\.tsx?$/, /\.test\.tsx?$/, /\.mdx?$/, /(^|\/)\.storybook\//];

export const isIgnored = (file: string) => IGNORED.some((pattern) => pattern.test(file));

export const detectTargets = (files: string[]): Record<App, boolean> => {
  const relevant = files.filter((file) => !isIgnored(file));
  const watches = (prefixes: string[]) =>
    relevant.some(
      (file) => SHARED.includes(file) || prefixes.some((prefix) => file.startsWith(prefix)),
    );
  return { web: watches(WATCH.web), admin: watches(WATCH.admin) };
};

const ALL: Record<App, boolean> = { web: true, admin: true };

/**
 * base..head の差分から判定する。起点がないとき (手動実行・最後に完了した deploy が成功していないとき) と、
 * 差分を取れないとき (force push で起点のコミットが消えたとき) は両方を deploy する
 */
const detectFromGit = (base: string | undefined, head: string): Record<App, boolean> => {
  if (!base || /^0+$/.test(base)) return ALL;
  // NOTE: リネームは移動先しか出ないため、--no-renames で移動元 (削除) と移動先 (追加) の両方を出す。
  //       app/web から app/admin へ移したときに、web から消えた変更も deploy するため
  const diff = Bun.spawnSync(["git", "diff", "--name-only", "--no-renames", base, head]);
  if (diff.exitCode !== 0) {
    console.warn(`git diff ${base} ${head} に失敗したため、両方を deploy します`);
    return ALL;
  }
  return detectTargets(diff.stdout.toString().split("\n").filter(Boolean));
};

if (import.meta.main) {
  const [base, head = "HEAD"] = process.argv.slice(2);
  const targets = detectFromGit(base, head);
  console.log(`deploy する対象: web=${targets.web} admin=${targets.admin}`);
  const output = process.env.GITHUB_OUTPUT;
  if (output) appendFileSync(output, `web=${targets.web}\nadmin=${targets.admin}\n`);
}
