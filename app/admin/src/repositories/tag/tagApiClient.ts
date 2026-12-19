import type { Result } from "@portfolio/schema";
import type { TagFormInput, TagOutput } from "../../usecase/tag/tagInteractor";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出すタグの操作 */
export interface ITagApiClient {
  /** タグの詳細と、いまのブログの件数 (削除の確認に使う) */
  get(id: string): Promise<Result<TagOutput>>;
  create(input: TagFormInput): Promise<Result<TagOutput>>;
  update(id: string, input: TagFormInput): Promise<Result<TagOutput>>;
  delete(id: string): Promise<Result<null>>;
}

const path = (id: string) => `/api/tags/${encodeURIComponent(id)}`;

const jsonBody = (input: TagFormInput): RequestInit => ({
  headers: { "content-type": "application/json" },
  body: JSON.stringify(input),
});

/** admin の API ルート (/api/tags) を呼ぶ */
export class TagApiClient implements ITagApiClient {
  get(id: string): Promise<Result<TagOutput>> {
    return requestJson(path(id), { method: "GET" });
  }

  create(input: TagFormInput): Promise<Result<TagOutput>> {
    return requestJson("/api/tags", { method: "POST", ...jsonBody(input) });
  }

  update(id: string, input: TagFormInput): Promise<Result<TagOutput>> {
    return requestJson(path(id), { method: "PUT", ...jsonBody(input) });
  }

  delete(id: string): Promise<Result<null>> {
    return requestJson(path(id), { method: "DELETE" });
  }
}
