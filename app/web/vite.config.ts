import build, { defaultOptions as buildDefaultOptions } from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import tailwindcss from "@tailwindcss/vite";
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
      client: { input: ["/app/client.ts", "/app/style.css"] },
    }),
    tailwindcss(),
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
