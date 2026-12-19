import { appError, err, type Result } from "@portfolio/schema";
import type { AdminService } from "@portfolio/web/rpc";

type AdminServiceStub = Service<AdminService>;

/**
 * web Worker の AdminService (PORTFOLIO_WEB binding) を呼び出す薄いクライアント
 * AdminService は Result を返すが、RPC 自体の失敗 (web Worker が起動していない等) は例外になるため INTERNAL_ERROR に変換する
 */
export const callWeb = async <T>(
  env: { PORTFOLIO_WEB: AdminServiceStub },
  fn: (service: AdminServiceStub) => Promise<Result<T>>,
): Promise<Result<T>> => {
  try {
    return await fn(env.PORTFOLIO_WEB);
  } catch (e) {
    console.error(e);
    return err(appError("INTERNAL_ERROR", "web Worker (AdminService) の呼び出しに失敗しました"));
  }
};
