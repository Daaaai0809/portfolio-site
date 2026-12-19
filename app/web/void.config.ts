import { defineConfig } from "void/config";

// NOTE: ポートフォリオ本体の Worker。公開サイトと Admin Worker 向け RPC (AdminService) を同一 Worker で配信する
// Void は wrangler の名前付き環境 (env.dev / env.production) に対応していないため、PORTFOLIO_ENV で値を切り替える
// (未指定はローカル開発用。dev / production の deploy の確認は #77 で行う)
type Target = "local" | "dev" | "production";

const targets = {
  local: {
    name: "portfolio-web",
    domain: undefined,
    database: "portfolio",
    // NOTE: ローカル用の識別子。実際の ID は dev / production に設定する
    databaseId: "portfolio-local",
    bucket: "portfolio-assets",
    // NOTE: ローカルは Vite の dev サーバーの /assets (routes/assets/[...key].dev.ts がローカルの R2 から配信する) を使う
    assetsBaseUrl: "http://localhost:5173/assets",
  },
  dev: {
    name: "portfolio-web-dev",
    // NOTE: dev は workers.dev の URL を使う
    domain: undefined,
    database: "portfolio-dev",
    // TODO: `wrangler d1 create portfolio-dev` で作成後、発行された ID に置き換える
    databaseId: "00000000-0000-0000-0000-000000000000",
    bucket: "portfolio-assets-dev",
    // NOTE: R2 (portfolio-assets-dev) のカスタムドメイン
    assetsBaseUrl: "https://dev-cdn.kabos-dev.com",
  },
  production: {
    name: "portfolio-web",
    domain: "kabos-dev.com",
    database: "portfolio",
    // TODO: `wrangler d1 create portfolio` で作成後、発行された ID に置き換える
    databaseId: "00000000-0000-0000-0000-000000000000",
    bucket: "portfolio-assets",
    // NOTE: R2 (portfolio-assets) のカスタムドメイン
    assetsBaseUrl: "https://cdn.kabos-dev.com",
  },
} satisfies Record<Target, unknown>;

const targetName = process.env.PORTFOLIO_ENV ?? "local";
if (!Object.hasOwn(targets, targetName)) {
  throw new Error(
    `PORTFOLIO_ENV は local / dev / production のいずれかにしてください: ${targetName}`,
  );
}
const target = targets[targetName as Target];

export default defineConfig({
  head: {
    htmlAttrs: { lang: "en" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
    link: [{ rel: "icon", href: "/favicon.ico" }],
  },
  worker: {
    compatibility_date: "2026-12-01",
    compatibility_flags: ["nodejs_compat"],
    vars: {
      // NOTE: 画像 (R2) の配信 URL のベース
      ASSETS_BASE_URL: target.assetsBaseUrl,
    },
  },
  // NOTE: binding 名は HonoX のときと同じ (DB / BUCKET) にする
  inference: {
    bindings: { db: "DB", storage: "BUCKET" },
  },
  cloudflare: {
    name: target.name,
    observability: { enabled: true },
    routes: target.domain ? [{ pattern: target.domain, custom_domain: true }] : [],
    d1_databases: [
      {
        binding: "DB",
        database_name: target.database,
        database_id: target.databaseId,
        // NOTE: スキーマとマイグレーションの正は pkg/db (drizzle-kit generate で生成する)。
        //       ローカルの `void db migrate` は db/migrations (pkg/db/migrations へのシンボリックリンク) を読む
        migrations_dir: "../../pkg/db/migrations",
      },
    ],
    r2_buckets: [{ binding: "BUCKET", bucket_name: target.bucket }],
  },
});
