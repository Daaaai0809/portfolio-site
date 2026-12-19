/**
 * 環境 (dev / production) を指定して void コマンドを実行する。
 *
 * Void は wrangler の名前付き環境に対応しておらず、Cloudflare のリソース ID などの記録 (void.lock.json) を
 * アプリのディレクトリに 1 つしか持てない。同じディレクトリから dev と production の両方に deploy すると記録が混ざり、
 * Void が記録したリソース ID が別の環境に引き継がれるおそれがある。
 * そのため環境ごとの記録 (void.lock.<env>.json) をコミットしておき、実行中だけ void.lock.json として置く。
 *
 * 使い方 (アプリのディレクトリで実行する): bun ../../pkg/void-config/src/void-env.ts <dev|production> <void の引数...>
 */
import { copyFileSync, existsSync, renameSync } from "node:fs";
import { join } from "node:path";

export const TARGETS = ["dev", "production"] as const;
export type Target = (typeof TARGETS)[number];

export const LOCK_FILE = "void.lock.json";
export const lockFileFor = (target: Target) => `void.lock.${target}.json`;

export const isTarget = (value: string | undefined): value is Target =>
  (TARGETS as readonly string[]).includes(value ?? "");

/** void コマンドを実行し、終了コードを返す */
export type RunVoid = (args: string[], env: Record<string, string>) => Promise<number>;

const runVoid: RunVoid = async (args, env) => {
  // NOTE: `bun --bun` (Bun のランタイム) では動かさず、void の shebang どおり Node で動かす (Node 24.22+ / 26.12+ が必要)。
  //       Bun の spawnSync は fd 3 の出力を受け取れず、deploy の Drizzle スキーマのチェック (子プロセスが fd 3 に結果を書く) が必ず失敗するため
  const child = Bun.spawn(["bun", "void", ...args], {
    env: { ...process.env, ...env },
    stdio: ["inherit", "inherit", "inherit"],
  });
  // NOTE: Ctrl+C は子プロセスにも届く。子が終了するまで待ち、記録を必ず戻す
  const ignore = () => {};
  process.on("SIGINT", ignore);
  process.on("SIGTERM", ignore);
  try {
    return await child.exited;
  } finally {
    process.off("SIGINT", ignore);
    process.off("SIGTERM", ignore);
  }
};

export const withTargetLock = async (
  root: string,
  target: Target,
  args: string[],
  run: RunVoid = runVoid,
): Promise<number> => {
  const active = join(root, LOCK_FILE);
  const saved = join(root, lockFileFor(target));
  // NOTE: 前回の実行が途中で止まると void.lock.json が残る。どの環境の記録か分からないため上書きしない
  if (existsSync(active)) {
    throw new Error(
      `${active} が残っています。どの環境の記録かを確認し、void.lock.<env>.json に移してから再実行してください`,
    );
  }
  if (existsSync(saved)) copyFileSync(saved, active);
  try {
    return await run(args, { PORTFOLIO_ENV: target });
  } finally {
    // NOTE: 失敗しても Void が作成したリソースの記録は残す (再実行で同じリソースを使うため)
    if (existsSync(active)) renameSync(active, saved);
  }
};

if (import.meta.main) {
  const [target, ...args] = process.argv.slice(2);
  if (!isTarget(target) || args.length === 0) {
    console.error("使い方: void-env.ts <dev|production> <void の引数...>");
    process.exit(2);
  }
  process.exit(await withTargetLock(process.cwd(), target, args));
}
