import { appError, err, type Result } from "@portfolio/schema";
import type { AdminService } from "@portfolio/web/rpc";

/** web Worker の AdminService (Service Binding のスタブ) */
export type AdminServiceStub = Service<AdminService>;

/**
 * AdminService を呼び出す。AdminService は Result を返すが、RPC 自体の失敗 (web Worker が起動していない等) は
 * 例外になるため INTERNAL_ERROR に変換する
 */
export const callAdminService = async <T>(fn: () => Promise<Result<T>>): Promise<Result<T>> => {
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    return err(appError("INTERNAL_ERROR", "web Worker (AdminService) の呼び出しに失敗しました"));
  }
};
