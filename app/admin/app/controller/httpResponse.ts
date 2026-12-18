import type { ErrorCode, Result } from "@portfolio/schema";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

const STATUS: Record<ErrorCode, ContentfulStatusCode> = {
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  CONFLICT: 409,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  INTERNAL_ERROR: 500,
};

/** Result を JSON のレスポンスにする。エラーはコードに応じたステータスで返す (本文は Result のまま) */
export const jsonResult = <T>(c: Context, result: Result<T>) =>
  c.json(result, result.ok ? 200 : STATUS[result.error.code]);
