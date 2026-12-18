import { WorkerEntrypoint } from "cloudflare:workers";
import type { WebBindings } from "../bindings";
import {
  checkHealth,
  createServiceContext,
  deleteImage,
  getLinkCards,
  uploadImage,
  type ServiceContext,
} from "../services";
import type { ImageUploadInput } from "@portfolio/schema";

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

  /** 画像を R2 に保存し、キーと配信 URL を返す */
  async uploadImage(input: ImageUploadInput) {
    return uploadImage(this.#service(), input);
  }

  /** R2 から画像を削除する (差し替え・削除時に古い画像を消す) */
  async deleteImage(key: string | null) {
    return deleteImage(this.#service(), key);
  }

  /** Markdown のリンクカード (URL だけの行) の OGP を取得する (エディタのプレビュー用) */
  async getLinkCards(urls: string[]) {
    return getLinkCards(this.#service(), urls);
  }
}

export type { HealthStatus } from "../services/health";
export type { UploadedImage } from "../services/image";
