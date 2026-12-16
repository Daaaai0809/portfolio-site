import { WorkerEntrypoint } from "cloudflare:workers";
import type { WebBindings } from "../bindings";
import { checkHealth, createServiceContext, type ServiceContext } from "../services";

// NOTE: Admin Worker 専用の RPC エントリポイント。Service Binding (PORTFOLIO_WEB) 経由でのみ呼び出され、公開ルートからは到達しない
// 各メソッドはサービス層を audience: "admin" で呼び出し、例外を投げずに Result を返す
// Blog / Tag / Product の作成・更新・削除などのメソッドをここに追加する
export class AdminService extends WorkerEntrypoint<WebBindings> {
  // NOTE: # の private メソッドは RPC として公開されない。WorkerEntrypoint の ctx (ExecutionContext) と名前が衝突しないようにする
  #service(): ServiceContext {
    return createServiceContext(this.env, "admin");
  }

  /** 疎通確認 (D1 への接続も確認する) */
  async ping() {
    return checkHealth(this.#service());
  }
}

export type { HealthStatus } from "../services/health";
