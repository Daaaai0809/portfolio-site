import { resolve } from "node:path";
import MagicString from "magic-string";
import type { Plugin } from "vite";

/** Void が Worker のコードを動かす Vite の environment の名前 */
export const VOID_WORKER_ENVIRONMENT = "void_worker";

/** island の SSR で使うパッケージ。void_worker で事前バンドルし、インスタンスを 1 つにする */
const REACT_PACKAGES = ["react", "react/jsx-runtime", "react/jsx-dev-runtime"];

/**
 * Void のアプリに共通の Vite の設定
 *
 * bun の isolated install では、island の `react` が事前バンドルされず、事前バンドルされた `react-dom/server` と
 * 別のインスタンスになるため、SSR で `Invalid hook call` になる。react を 1 つにまとめ、void_worker でも事前バンドルする
 */
export const voidApp = (): Plugin => ({
  name: "portfolio:void-app",
  config: () => ({
    resolve: { dedupe: ["react", "react-dom"] },
    environments: {
      [VOID_WORKER_ENVIRONMENT]: {
        optimizeDeps: { include: REACT_PACKAGES },
      },
    },
  }),
});

export type WorkerEntryExport = {
  /** export するモジュール。Vite のルートからの絶対パス (例: `/src/rpc/admin-service.ts`) */
  from: string;
  /** export する名前 (例: `["AdminService"]`) */
  names: string[];
};

/** Void が生成する Worker のエントリ (Vite のルートからの相対パス) */
const WORKER_ENTRY = ".void/entry.ts";

/**
 * Void が生成する Worker のエントリに named export を追記する
 *
 * Void のネイティブアプリはエントリ (`.void/entry.ts`) を自動で生成し、独自の named export を足す設定がない。
 * Service Binding で呼ばれる WorkerEntrypoint などを export するために、生成されたエントリの末尾に export 文を追記する
 *
 * NOTE: `.void/entry.ts` は Void の内部の仕組みのため、Void を更新したらビルド成果物に export が残っているかを確認する
 */
export const exportFromWorkerEntry = (exports: WorkerEntryExport[]): Plugin => {
  let entry = "";
  return {
    name: "portfolio:export-from-worker-entry",
    enforce: "post",
    configResolved(config) {
      entry = normalizePath(resolve(config.root, WORKER_ENTRY));
    },
    transform(code, id) {
      if (normalizePath(id.split("?")[0] ?? "") !== entry) return;
      const s = new MagicString(code);
      s.append(`\n${exports.map(toExportStatement).join("\n")}\n`);
      return { code: s.toString(), map: s.generateMap({ hires: true, source: id }) };
    },
  };
};

const toExportStatement = ({ from, names }: WorkerEntryExport) =>
  `export { ${names.join(", ")} } from ${JSON.stringify(from)};`;

const normalizePath = (path: string) => path.replaceAll("\\", "/");
