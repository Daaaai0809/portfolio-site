import type {} from "void";
import type { AdminService } from "../../void-web/src/rpc/admin-service";

declare module "void" {
  interface CloudBindings {
    PORTFOLIO_WEB: Service<AdminService>;
    // NOTE: worker.vars は c.env に型が付かないため手で宣言する (env.ts で宣言する方法もある)
    CF_ACCESS_TEAM_DOMAIN: string;
    CF_ACCESS_AUD: string;
    ALLOWED_GITHUB_LOGIN: string;
  }
}
