import { appError, err, type Result } from "@portfolio/schema";

/**
 * admin の API ルート (/api/...) を fetch で呼ぶ。本文は Result の JSON
 * - Access のセッション切れなどで JSON 以外 (ログイン画面など) が返ったときは UNAUTHORIZED にし、再読み込みを促す
 * - 通信の失敗は INTERNAL_ERROR にする
 */
export const requestJson = async <T>(input: string, init: RequestInit): Promise<Result<T>> => {
  try {
    const response = await fetch(input, {
      ...init,
      headers: { accept: "application/json", ...init.headers },
    });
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
