import type {} from "void";
import type { AdminService } from "@portfolio/web/rpc";

declare module "void" {
  interface CloudBindings {
    // NOTE: DB / R2 の binding は持たせず、必ず web Worker の AdminService (RPC) を経由して操作する。
    //       void.config.ts の services からは Fetcher の型が付くため、RPC のメソッドの型をここで付ける
    PORTFOLIO_WEB: Service<AdminService>;
    // NOTE: worker.vars は c.env に型が付かないため手で宣言する
    CF_ACCESS_TEAM_DOMAIN: string;
    CF_ACCESS_AUD: string;
    ALLOWED_GITHUB_LOGIN: string;
    // NOTE: secret (env.ts で宣言)。ローカル開発では未設定のため optional
    GITHUB_TOKEN?: string;
  }
}
