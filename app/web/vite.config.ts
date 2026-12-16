import build, { defaultOptions as buildDefaultOptions } from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import { markdown } from "@portfolio/markdown/vite";
import tailwindcss from "@tailwindcss/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import honox from "honox/vite";
import { defineConfig } from "vite";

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
      // NOTE: /app/markdown.ts は @portfolio/markdown のスタイル (vanilla-extract・KaTeX) の CSS を出力するためのエントリ
      client: { input: ["/app/client.ts", "/app/style.css", "/app/markdown.ts"] },
    }),
    tailwindcss(),
    // NOTE: client のビルドは --mode client で動くため、既定 (mode が production のときだけ short) だと
    //       server と client でクラス名がずれる。どちらのビルドでも同じクラス名になるよう固定する
    vanillaExtractPlugin({ identifiers: "short" }),
    markdown(),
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
