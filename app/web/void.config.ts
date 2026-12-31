import { fontLinks } from "@portfolio/ui/fonts";
import { defineConfig } from "void/config";
import { SITE_MENU_SCRIPT } from "./src/lib/site-menu";
import { THEME_SCRIPT } from "./src/lib/theme";

// NOTE: ポートフォリオ本体の Worker。公開サイトと Admin Worker 向け RPC (AdminService) を同一 Worker で配信する
// Void は wrangler の名前付き環境 (env.dev / env.production) に対応していないため、PORTFOLIO_ENV で値を切り替える
// (未指定はローカル開発用。dev / production の deploy の確認は #77 で行う)
type Target = "local" | "dev" | "production";

type TargetConfig = {
  name: string;
  /** カスタムドメイン (local は使わない) */
  domain?: string;
  /**
   * Cloudflare Access で保護するか。保護する環境は Access を経由しない経路を作らないため、
   * workers.dev / Preview URL を無効にしてカスタムドメインだけで配信する
   */
  accessProtected: boolean;
  database: string;
  databaseId: string;
  bucket: string;
  assetsBaseUrl: string;
  /** Workers AI を呼び出すときに介する AI Gateway の ID (ダッシュボードで作成しておく) */
  aiGatewayId: string;
};

const targets = {
  local: {
    name: "portfolio-web",
    accessProtected: false,
    database: "portfolio",
    // NOTE: ローカル用の識別子。実際の ID は dev / production に設定する
    databaseId: "portfolio-local",
    bucket: "portfolio-assets",
    // NOTE: ローカルは Vite の dev サーバーの /assets (routes/assets/[...key].dev.ts がローカルの R2 から配信する) を使う
    assetsBaseUrl: "http://localhost:5173/assets",
    // NOTE: Workers AI はローカルで動かせず、実際のアカウントの AI Gateway を使う
    aiGatewayId: "portfolio-web-dev",
  },
  dev: {
    name: "portfolio-web-dev",
    // NOTE: Zero Trust の Access Application (portfolio-web-dev) で保護する。認証要素は admin と同じ (GitHub IdP)
    domain: "dev-web.kabos-dev.com",
    accessProtected: true,
    database: "portfolio-dev",
    databaseId: "77bfa934-37a7-49cc-9de9-71de0168b121",
    bucket: "portfolio-assets-dev",
    // NOTE: R2 (portfolio-assets-dev) のカスタムドメイン
    assetsBaseUrl: "https://dev-cdn.kabos-dev.com",
    aiGatewayId: "portfolio-web-dev",
  },
  production: {
    name: "portfolio-web",
    domain: "kabos-dev.com",
    accessProtected: false,
    database: "portfolio",
    databaseId: "8cfbc278-174e-4af9-ba10-a837b15dd897",
    bucket: "portfolio-assets",
    // NOTE: R2 (portfolio-assets) のカスタムドメイン
    assetsBaseUrl: "https://cdn.kabos-dev.com",
    aiGatewayId: "portfolio-web",
  },
} satisfies Record<Target, TargetConfig>;

const targetName = process.env.PORTFOLIO_ENV ?? "local";
if (!Object.hasOwn(targets, targetName)) {
  throw new Error(
    `PORTFOLIO_ENV は local / dev / production のいずれかにしてください: ${targetName}`,
  );
}
const target: TargetConfig = targets[targetName as Target];

export default defineConfig({
  head: {
    htmlAttrs: { lang: "en" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
    // NOTE: Web フォント (Noto Sans JP) を読み込む (@portfolio/ui/fonts)
    link: [
      ...fontLinks,
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    // NOTE: テーマ (Light / Dark) の反映と、ヘッダーのトグルでの切り替え (src/lib/theme.ts)。
    //       保存したテーマを描画前に反映し、読み込み時の配色のちらつきを防ぐため <head> に入れる
    // NOTE: モバイル版のメニューのリンクを押したときに閉じる処理 (src/lib/site-menu.ts) も入れる
    script: [{ innerHTML: THEME_SCRIPT }, { innerHTML: SITE_MENU_SCRIPT }],
  },
  worker: {
    compatibility_date: "2026-12-01",
    compatibility_flags: ["nodejs_compat"],
    vars: {
      // NOTE: 画像 (R2) の配信 URL のベース
      ASSETS_BASE_URL: target.assetsBaseUrl,
      AI_GATEWAY_ID: target.aiGatewayId,
    },
  },
  // NOTE: binding 名は HonoX のときと同じ (DB / BUCKET) にする
  inference: {
    bindings: { db: "DB", storage: "BUCKET" },
  },
  cloudflare: {
    // NOTE: deploy 先のアカウント (ID は秘密情報ではない)。CI でアカウントを選ぶ確認を出さないために固定する
    account_id: "86d8f545823c67dcd13d89657854d6ad",
    name: target.name,
    observability: { enabled: true },
    // NOTE: Access で保護しない環境 (local / production) は workers.dev / Preview URL の設定を変えない
    ...(target.accessProtected ? { workers_dev: false, preview_urls: false } : {}),
    routes: target.domain ? [{ pattern: target.domain, custom_domain: true }] : [],
    d1_databases: [
      {
        binding: "DB",
        database_name: target.database,
        database_id: target.databaseId,
        // NOTE: マイグレーションは void db generate (bun run db:generate) で db/schema から生成する。
        //       Void は ./db/migrations 以外を受け付けない
        migrations_dir: "./db/migrations",
      },
    ],
    // NOTE: ブログの要約の生成に使う
    ai: { binding: "AI" },
    r2_buckets: [{ binding: "BUCKET", bucket_name: target.bucket }],
  },
});
