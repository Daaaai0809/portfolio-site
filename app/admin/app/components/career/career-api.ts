import { appError, err, type Result } from "@portfolio/schema";
import type { CareerOutput } from "../../usecase/career/careerInteractor";

/** 管理画面 (ブラウザ) から呼び出す経歴の操作 */
export type CareerApi = {
  create(form: FormData): Promise<Result<CareerOutput>>;
  update(id: string, form: FormData): Promise<Result<CareerOutput>>;
  delete(id: string): Promise<Result<null>>;
  /** 表示順に並べたすべての経歴の ID */
  reorder(ids: string[]): Promise<Result<CareerOutput[]>>;
};

/** admin の API ルート (/api/careers) を fetch で呼ぶ。本文は Result の JSON */
const request = async <T>(input: string, init: RequestInit): Promise<Result<T>> => {
  try {
    const response = await fetch(input, {
      ...init,
      headers: { accept: "application/json", ...init.headers },
    });
    // NOTE: Access のセッション切れなどで JSON 以外 (ログイン画面など) が返ったときは、再読み込みを促す
    if (!response.headers.get("content-type")?.includes("application/json")) {
      return err(
        appError(
          "UNAUTHORIZED",
          "ログインの有効期限が切れた可能性があります。再読み込みしてください",
        ),
      );
    }
    return (await response.json()) as Result<T>;
  } catch {
    return err(
      appError("INTERNAL_ERROR", "通信に失敗しました。時間をおいてもう一度お試しください"),
    );
  }
};

export const httpCareerApi: CareerApi = {
  create: (form) => request("/api/careers", { method: "POST", body: form }),
  update: (id, form) =>
    request(`/api/careers/${encodeURIComponent(id)}`, { method: "PUT", body: form }),
  delete: (id) => request(`/api/careers/${encodeURIComponent(id)}`, { method: "DELETE" }),
  reorder: (ids) =>
    request("/api/careers/order", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids }),
    }),
};

/** 所属期間の表示 (`YYYY-MM-DD ~ YYYY-MM-DD`、終了日なしは `~ 現在`) */
export const formatPeriod = ({ startDate, endDate }: Pick<CareerOutput, "startDate" | "endDate">) =>
  `${startDate} ~ ${endDate ?? "現在"}`;
