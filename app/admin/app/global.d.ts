import type {} from "hono";
import type { AdminService } from "@portfolio/web/rpc";

declare global {
  interface Env {
    // NOTE: DB / R2 の binding は持たせず、必ず web Worker の AdminService (RPC) を経由して操作する
    PORTFOLIO_WEB: Service<AdminService>;
    CF_ACCESS_TEAM_DOMAIN: string;
    CF_ACCESS_AUD: string;
    ALLOWED_GITHUB_LOGIN: string;
  }
}

declare module "hono" {
  interface Env {
    Variables: {};
    Bindings: globalThis.Env;
  }
}
