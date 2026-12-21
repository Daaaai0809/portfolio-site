import type { Result } from "@portfolio/schema";
import type { TechnologyResponse } from "../../controller/technology/schema";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出す使用技術の操作 */
export interface ITechnologyApiClient {
  /** 使用技術の詳細と、いまの Product の件数 (削除の確認に使う) */
  get(id: string): Promise<Result<TechnologyResponse>>;
  /** フォーム (multipart/form-data) の内容で使用技術を作成する */
  create(form: FormData): Promise<Result<TechnologyResponse>>;
  /** フォーム (multipart/form-data) の内容で使用技術を編集する */
  update(id: string, form: FormData): Promise<Result<TechnologyResponse>>;
  delete(id: string): Promise<Result<null>>;
}

const path = (id: string) => `/api/technologies/${encodeURIComponent(id)}`;

/** admin の API ルート (/api/technologies) を呼ぶ */
export class TechnologyApiClient implements ITechnologyApiClient {
  get(id: string): Promise<Result<TechnologyResponse>> {
    return requestJson(path(id), { method: "GET" });
  }

  create(form: FormData): Promise<Result<TechnologyResponse>> {
    return requestJson("/api/technologies", { method: "POST", body: form });
  }

  update(id: string, form: FormData): Promise<Result<TechnologyResponse>> {
    return requestJson(path(id), { method: "PUT", body: form });
  }

  delete(id: string): Promise<Result<null>> {
    return requestJson(path(id), { method: "DELETE" });
  }
}
