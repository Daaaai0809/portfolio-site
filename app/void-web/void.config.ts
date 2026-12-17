import { defineConfig } from "void/config";

// NOTE: PoC (#72)。既存の app/web/wrangler.jsonc と同じ binding 名・リソース名を使う
// Void は wrangler の名前付き環境 (env.dev / env.production) に非対応のため、PORTFOLIO_ENV で値を切り替える
const target = (process.env.PORTFOLIO_ENV ?? "local") as "local" | "dev" | "production";
const resources = {
  local: {
    name: "portfolio-void-web",
    db: "portfolio",
    dbId: "portfolio-local",
    bucket: "portfolio-assets",
  },
  dev: {
    name: "portfolio-void-web-dev",
    db: "portfolio-dev",
    dbId: "00000000-0000-0000-0000-000000000001",
    bucket: "portfolio-assets-dev",
  },
  production: {
    name: "portfolio-void-web",
    db: "portfolio",
    dbId: "00000000-0000-0000-0000-000000000002",
    bucket: "portfolio-assets",
  },
}[target];

export default defineConfig({
  worker: {
    compatibility_date: "2026-12-01",
    compatibility_flags: ["nodejs_compat"],
  },
  inference: {
    bindings: { db: "DB", storage: "BUCKET" },
  },
  cloudflare: {
    name: resources.name,
    workers_dev: false,
    preview_urls: false,
    d1_databases: [
      {
        binding: "DB",
        database_name: resources.db,
        database_id: resources.dbId,
        migrations_dir: "../../pkg/db/migrations",
      },
    ],
    r2_buckets: [{ binding: "BUCKET", bucket_name: resources.bucket }],
  },
});
