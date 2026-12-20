import type { Result } from "@portfolio/schema";
import type { TagRequest, TagResponse } from "../../controller/tag/schema";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出すタグの操作 */
export interface ITagApiClient {
  /** タグの詳細と、いまのブログの件数 (削除の確認に使う) */
  get(id: string): Promise<Result<TagResponse>>;
  create(input: TagRequest): Promise<Result<TagResponse>>;
  update(id: string, input: TagRequest): Promise<Result<TagResponse>>;
  delete(id: string): Promise<Result<null>>;
}

const path = (id: string) => `/api/tags/${encodeURIComponent(id)}`;

const jsonBody = (input: TagRequest): RequestInit => ({
  headers: { "content-type": "application/json" },
  body: JSON.stringify(input),
});

/** admin の API ルート (/api/tags) を呼ぶ */
export class TagApiClient implements ITagApiClient {
  get(id: string): Promise<Result<TagResponse>> {
    return requestJson(path(id), { method: "GET" });
  }

  create(input: TagRequest): Promise<Result<TagResponse>> {
    return requestJson("/api/tags", { method: "POST", ...jsonBody(input) });
  }

  update(id: string, input: TagRequest): Promise<Result<TagResponse>> {
    return requestJson(path(id), { method: "PUT", ...jsonBody(input) });
  }

  delete(id: string): Promise<Result<null>> {
    return requestJson(path(id), { method: "DELETE" });
  }
}
