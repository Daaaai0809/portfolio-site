import { defaultClientConditions } from "vite";
import type { Plugin } from "vite";

// NOTE: 変換パイプラインの依存のうち CommonJS のもの (highlight.js は rehype-highlight、debug は micromark の development 版、extend は unified が使う)
const commonJsDependencies = ["highlight.js", "debug", "extend"];

/**
 * `@portfolio/markdown` を HonoX (Cloudflare Workers) の app で使うための Vite の設定
 *
 * - dev: honox は ssr.noExternal: true にするため、依存も Vite が ESM として読み込む。
 *   CommonJS の依存は ESM として評価できず失敗するため、明示して externalize し Node に読み込ませる
 *   (ssr.optimizeDeps で事前バンドルすると honox の island の変換が ?v= 付きのパスを読もうとして失敗するため使わない)
 * - build: @hono/vite-build は ssr.target を webworker にするため、server のビルドで browser の export が選ばれる。
 *   decode-named-character-reference (micromark が使う) の browser 版は DOMParser を使い workerd で動かないため、workerd / worker の export を優先させる
 */
export const markdown = (): Plugin => ({
  name: "@portfolio/markdown",
  config: (_, { command }) =>
    command === "serve"
      ? { ssr: { external: commonJsDependencies } }
      : { ssr: { resolve: { conditions: ["workerd", "worker", ...defaultClientConditions] } } },
});
