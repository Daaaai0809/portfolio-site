import { WorkerEntrypoint } from "cloudflare:workers";

// NOTE: Admin Worker 専用の RPC エントリポイント。Service Binding (PORTFOLIO_WEB) 経由でのみ呼び出され、公開ルートからは到達しない
// Blog / Tag / Product の作成・更新・削除などのメソッドをここに追加する
export class AdminService extends WorkerEntrypoint<Env> {}
