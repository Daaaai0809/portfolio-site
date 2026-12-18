import build, { defaultOptions as buildDefaultOptions } from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import { markdown } from "@portfolio/markdown/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import honox from "honox/vite";
import { copyFile, mkdir } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { defineConfig, type Plugin } from "vite";

/**
 * Worker のビルドで .wasm の import をバンドルせず、dist/wasm/ に出力して相対パスの import のまま残す
 * NOTE: Workers は実行時に wasm をコンパイルできないため、wasm は Worker のモジュール (CompiledWasm) として
 *       アップロードする必要がある。wrangler は .wasm の import をそのモジュールとして扱う
 */
const workerWasmModules = (): Plugin => {
  const files = new Map<string, string>();
  return {
    name: "worker-wasm-modules",
    apply: "build",
    enforce: "pre",
    applyToEnvironment: (environment) => environment.config.consumer === "server",
    async resolveId(source, importer) {
      if (!source.endsWith(".wasm")) return undefined;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      if (!resolved) return undefined;
      const fileName = `wasm/${basename(resolved.id)}`;
      files.set(fileName, resolved.id);
      return { id: `./${fileName}`, external: true };
    },
    // NOTE: SSR のビルドは emitFile したアセットを出力しない (build.ssrEmitAssets) ため、出力先に直接コピーする
    async writeBundle(options) {
      const outDir = options.dir ?? "dist";
      for (const [fileName, path] of files) {
        await mkdir(dirname(join(outDir, fileName)), { recursive: true });
        await copyFile(path, join(outDir, fileName));
      }
    },
  };
};

/**
 * dev サーバー (Node) で、OGP 画像の生成ライブラリを Vite で変換せず Node で直接読み込む
 * NOTE: HonoX は ssr.noExternal: true ですべての依存を Vite で変換するが、@cf-wasm/og の依存には CommonJS (require) があり
 *       Vite の変換では動かない。Node 向け (node 条件) の実装は wasm をインラインで持つため、そのまま読み込めば動く
 */
const devExternalOgImage = (): Plugin => ({
  name: "dev-external-og-image",
  apply: "serve",
  config: () => ({ ssr: { external: ["@cf-wasm/og"] } }),
});

export default defineConfig({
  build: {
    rolldownOptions: {
      // NOTE: cloudflare:workers 等は workerd のランタイムが提供するためバンドルしない
      external: [/^cloudflare:/],
    },
  },
  plugins: [
    honox({
      devServer: { adapter },
      // NOTE: /app/style.ts は app の CSS (@portfolio/ui・@portfolio/markdown・app の vanilla-extract) を出力するためのエントリ
      client: { input: ["/app/client.ts", "/app/style.ts"] },
    }),
    // NOTE: client のビルドは --mode client で動くため、既定 (mode が production のときだけ short) だと
    //       server と client でクラス名がずれる。どちらのビルドでも同じクラス名になるよう固定する
    vanillaExtractPlugin({ identifiers: "short" }),
    markdown(),
    devExternalOgImage(),
    workerWasmModules(),
    build({
      // NOTE: @hono/vite-build は default export のハンドラしか出力しないため、
      // Admin Worker が Service Binding で呼び出す WorkerEntrypoint を生成したエントリから re-export する
      entryContentAfterHooks: [
        ...(buildDefaultOptions.entryContentAfterHooks ?? []),
        () => `export { AdminService } from "/app/rpc/admin-service.ts"`,
      ],
    }),
  ],
});
