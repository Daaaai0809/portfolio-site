import type { Result } from "@portfolio/schema";
import type { CareerReorderRequest, CareerResponse } from "../../controller/career/schema";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出す経歴の操作 */
export interface ICareerApiClient {
  /** フォーム (multipart/form-data) の内容で経歴を作成する */
  create(form: FormData): Promise<Result<CareerResponse>>;
  /** フォーム (multipart/form-data) の内容で経歴を編集する */
  update(id: string, form: FormData): Promise<Result<CareerResponse>>;
  delete(id: string): Promise<Result<null>>;
  /** 表示順に並べたすべての経歴の ID で並べ替える */
  reorder(ids: string[]): Promise<Result<CareerResponse[]>>;
}

const path = (id: string) => `/api/careers/${encodeURIComponent(id)}`;

/** admin の API ルート (/api/careers) を呼ぶ */
export class CareerApiClient implements ICareerApiClient {
  create(form: FormData): Promise<Result<CareerResponse>> {
    return requestJson("/api/careers", { method: "POST", body: form });
  }

  update(id: string, form: FormData): Promise<Result<CareerResponse>> {
    return requestJson(path(id), { method: "PUT", body: form });
  }

  delete(id: string): Promise<Result<null>> {
    return requestJson(path(id), { method: "DELETE" });
  }

  reorder(ids: string[]): Promise<Result<CareerResponse[]>> {
    return requestJson("/api/careers/order", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids } satisfies CareerReorderRequest),
    });
  }
}
