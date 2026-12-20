import { ok, type Result } from "@portfolio/schema";

/** 成功した Result の値を変換する (Usecase の Output → API のレスポンス)。失敗はそのまま返す */
export const mapOk = <T, U>(result: Result<T>, fn: (data: T) => U): Result<U> =>
  result.ok ? ok(fn(result.data)) : result;
