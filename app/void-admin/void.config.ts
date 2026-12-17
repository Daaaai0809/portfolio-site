import { defineConfig } from "void/config";

// NOTE: PoC (#72)。admin は DB / R2 を持たず、web の AdminService を Service Binding で呼ぶ
export default defineConfig({
  worker: {
    compatibility_date: "2026-12-01",
    compatibility_flags: ["nodejs_compat"],
    vars: {
      CF_ACCESS_TEAM_DOMAIN: "",
      CF_ACCESS_AUD: "",
      ALLOWED_GITHUB_LOGIN: "Daaaai0809",
    },
  },
  cloudflare: {
    name: "portfolio-void-admin",
    workers_dev: false,
    preview_urls: false,
    services: [
      { binding: "PORTFOLIO_WEB", service: "portfolio-void-web", entrypoint: "AdminService" },
    ],
  },
});
