import type { LinkCards, Result } from "@portfolio/schema";
import type {
  BlogLinkCardsRequest,
  BlogMediaResponse,
  BlogRequest,
  BlogResponse,
} from "../../controller/blog/schema";
import type { ILinkCardApiClient } from "../linkCardApiClient";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出すブログの操作 */
export interface IBlogApiClient extends ILinkCardApiClient {
  create(input: BlogRequest): Promise<Result<BlogResponse>>;
  update(id: string, input: BlogRequest): Promise<Result<BlogResponse>>;
  delete(id: string): Promise<Result<null>>;
  /** 本文に挿入するメディア (画像・動画) をアップロードし、配信 URL を返す */
  uploadMedia(file: File): Promise<Result<BlogMediaResponse>>;
}

const path = (id: string) => `/api/blogs/${encodeURIComponent(id)}`;

const json = (body: unknown): RequestInit => ({
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

/** admin の API ルート (/api/blogs) を呼ぶ */
export class BlogApiClient implements IBlogApiClient {
  create(input: BlogRequest): Promise<Result<BlogResponse>> {
    return requestJson("/api/blogs", { method: "POST", ...json(input) });
  }

  update(id: string, input: BlogRequest): Promise<Result<BlogResponse>> {
    return requestJson(path(id), { method: "PUT", ...json(input) });
  }

  delete(id: string): Promise<Result<null>> {
    return requestJson(path(id), { method: "DELETE" });
  }

  linkCards(urls: string[]): Promise<Result<LinkCards>> {
    return requestJson("/api/blogs/link-cards", {
      method: "POST",
      ...json({ urls } satisfies BlogLinkCardsRequest),
    });
  }

  uploadMedia(file: File): Promise<Result<BlogMediaResponse>> {
    // NOTE: 本文はファイルの中身そのもの (Content-Length はブラウザが付ける)。Content-Type にファイルの形式を送る
    return requestJson("/api/blogs/media", {
      method: "POST",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    });
  }
}
