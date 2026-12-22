import type { LinkCards, Result } from "@portfolio/schema";
import type {
  ProductLinkCardsRequest,
  ProductMediaResponse,
  ProductResponse,
} from "../../controller/product/schema";
import type { ILinkCardApiClient } from "../linkCardApiClient";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出す Product の操作 */
export interface IProductApiClient extends ILinkCardApiClient {
  /** フォーム (multipart/form-data。項目は ProductFormField) の内容で Product を作成する */
  create(form: FormData): Promise<Result<ProductResponse>>;
  /** フォーム (multipart/form-data。項目は ProductFormField) の内容で Product を編集する */
  update(id: string, form: FormData): Promise<Result<ProductResponse>>;
  delete(id: string): Promise<Result<null>>;
  /** 登録済みのサムネイルを 1 枚削除する (すぐに画像も消える) */
  deleteThumbnail(id: string, thumbnailId: string): Promise<Result<null>>;
  /** 概要に挿入するメディア (画像・動画) をアップロードし、配信 URL を返す */
  uploadMedia(file: File): Promise<Result<ProductMediaResponse>>;
}

const path = (id: string) => `/api/products/${encodeURIComponent(id)}`;

/** admin の API ルート (/api/products) を呼ぶ */
export class ProductApiClient implements IProductApiClient {
  create(form: FormData): Promise<Result<ProductResponse>> {
    return requestJson("/api/products", { method: "POST", body: form });
  }

  update(id: string, form: FormData): Promise<Result<ProductResponse>> {
    return requestJson(path(id), { method: "PUT", body: form });
  }

  delete(id: string): Promise<Result<null>> {
    return requestJson(path(id), { method: "DELETE" });
  }

  deleteThumbnail(id: string, thumbnailId: string): Promise<Result<null>> {
    return requestJson(`${path(id)}/thumbnails/${encodeURIComponent(thumbnailId)}`, {
      method: "DELETE",
    });
  }

  linkCards(urls: string[]): Promise<Result<LinkCards>> {
    return requestJson("/api/products/link-cards", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ urls } satisfies ProductLinkCardsRequest),
    });
  }

  uploadMedia(file: File): Promise<Result<ProductMediaResponse>> {
    // NOTE: 本文はファイルの中身そのもの (Content-Length はブラウザが付ける)。Content-Type にファイルの形式を送る
    return requestJson("/api/products/media", {
      method: "POST",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    });
  }
}
