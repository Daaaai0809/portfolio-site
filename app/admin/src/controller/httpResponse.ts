import type { ErrorCode, Result } from "@portfolio/schema";

const STATUS: Record<ErrorCode, number> = {
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  CONFLICT: 409,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  INTERNAL_ERROR: 500,
};

/** Result を JSON のレスポンスにする。エラーはコードに応じたステータスで返す (本文は Result のまま) */
export const jsonResult = <T>(result: Result<T>): Response =>
  Response.json(result, { status: result.ok ? 200 : STATUS[result.error.code] });
