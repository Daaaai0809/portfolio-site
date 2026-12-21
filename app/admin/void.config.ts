import { fontLinks } from "@portfolio/ui/fonts";
import { defineConfig } from "void/config";

// NOTE: Blog / Product の管理画面 Worker。Cloudflare Zero Trust (Access + GitHub IdP) で保護する
// DB / R2 の binding は持たせず、web Worker の AdminService を Service Binding (RPC) で呼び出して操作する
// Void は wrangler の名前付き環境 (env.dev / env.production) に対応していないため、PORTFOLIO_ENV で値を切り替える
// (未指定はローカル開発用。dev / production の deploy の確認は #77 で行う)
type Target = "local" | "dev" | "production";

type TargetConfig = {
  name: string;
  /** Access で保護するカスタムドメイン (local は使わない) */
  domain?: string;
  /** AdminService を持つ web Worker の名前 */
  webService: string;
  /** Access の JWT (Cf-Access-Jwt-Assertion) 検証に使う。値は公開されても問題ない (例: <team-name>.cloudflareaccess.com) */
  accessTeamDomain: string;
  accessAud: string;
};

const targets = {
  local: {
    name: "portfolio-admin",
    webService: "portfolio-web",
    // NOTE: dev サーバーでは検証をスキップする。ビルドした Worker (preview) では検証するため、未設定だと 500 になる
    accessTeamDomain: "",
    accessAud: "",
  },
  dev: {
    name: "portfolio-admin-dev",
    domain: "dev-admin.kabos-dev.com",
    webService: "portfolio-web-dev",
    // NOTE: Zero Trust の Access Application (portfolio-admin-dev)
    accessTeamDomain: "kabos-dev.cloudflareaccess.com",
    accessAud: "104149127f0b24b148dbcd288f197802a1590fa87bcc64052774c1ae16754ece",
  },
  production: {
    name: "portfolio-admin",
    domain: "admin.kabos-dev.com",
    webService: "portfolio-web",
    // NOTE: Zero Trust の Access Application (portfolio-admin)
    accessTeamDomain: "kabos-dev.cloudflareaccess.com",
    accessAud: "a14a02fead68dfeafcc52b6bf4c034106ddeaaeb4e774d13919d53b70113d7d1",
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
    // NOTE: 管理画面は日本語
    htmlAttrs: { lang: "ja" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
    // NOTE: Web フォント (Noto Sans JP) を読み込む (@portfolio/ui/fonts)
    link: [...fontLinks, { rel: "icon", href: "/favicon.ico" }],
  },
  worker: {
    compatibility_date: "2026-12-01",
    compatibility_flags: ["nodejs_compat"],
    vars: {
      CF_ACCESS_TEAM_DOMAIN: target.accessTeamDomain,
      CF_ACCESS_AUD: target.accessAud,
      // NOTE: ログインを許可する GitHub アカウント
      ALLOWED_GITHUB_LOGIN: "Daaaai0809",
    },
  },
  cloudflare: {
    // NOTE: deploy 先のアカウント (ID は秘密情報ではない)。CI でアカウントを選ぶ確認を出さないために固定する
    account_id: "86d8f545823c67dcd13d89657854d6ad",
    name: target.name,
    // NOTE: Access を経由しない経路を作らないため、workers.dev / Preview URL は無効にする
    workers_dev: false,
    preview_urls: false,
    routes: target.domain ? [{ pattern: target.domain, custom_domain: true }] : [],
    observability: { enabled: true },
    services: [
      { binding: "PORTFOLIO_WEB", service: target.webService, entrypoint: "AdminService" },
    ],
  },
});
