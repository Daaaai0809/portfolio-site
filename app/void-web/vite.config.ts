import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { voidReact } from "@void/react/plugin";
import { defineConfig, type Plugin } from "vite";
import { voidPlugin } from "void";

// NOTE: Void のネイティブアプリは Worker のエントリ (.void/entry.ts) を自動生成し、独自の named export を足す設定がない。
//       admin が Service Binding で呼ぶ WorkerEntrypoint を、生成されたエントリに追記して export する
const exportAdminService = (): Plugin => ({
  name: "portfolio:export-admin-service",
  enforce: "post",
  transform(code, id) {
    if (!id.replaceAll("\\", "/").endsWith("/.void/entry.ts")) return;
    return `${code}\nexport { AdminService } from "/src/rpc/admin-service.ts";\n`;
  },
});

export default defineConfig({
  // NOTE: bun の isolated install だと island の react と react-dom/server が別インスタンスになるため 1 つにまとめる
  resolve: { dedupe: ["react", "react-dom"] },
  environments: {
    void_worker: {
      optimizeDeps: { include: ["react", "react/jsx-runtime", "react/jsx-dev-runtime"] },
    },
  },
  plugins: [
    exportAdminService(),
    voidPlugin(),
    voidReact(),
    vanillaExtractPlugin({ identifiers: "short" }),
  ],
});
