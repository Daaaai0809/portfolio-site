import type { z } from "zod";

export const ERROR_CODES = [
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "CONFLICT",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INTERNAL_ERROR",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** フィールドのパス (`a.b.0.c` 形式) ごとのエラーメッセージ */
export type FieldErrors = Record<string, string[]>;

/** サービス層・RPC で返す共通エラー。RPC で受け渡せるようにプレーンなオブジェクトにする */
export type AppError = {
  code: ErrorCode;
  message: string;
  /** VALIDATION_ERROR のときのフィールドごとのメッセージ */
  fieldErrors?: FieldErrors;
};

export type Ok<T> = { ok: true; data: T };
export type Err<E extends AppError = AppError> = { ok: false; error: E };
/** サービス層・RPC の戻り値 */
export type Result<T, E extends AppError = AppError> = Ok<T> | Err<E>;

export const ok = <T>(data: T): Ok<T> => ({ ok: true, data });
export const err = <E extends AppError>(error: E): Err<E> => ({ ok: false, error });

export const appError = (code: ErrorCode, message: string, fieldErrors?: FieldErrors): AppError =>
  fieldErrors === undefined ? { code, message } : { code, message, fieldErrors };

/** zod のエラーをフィールドごとのメッセージに変換する。ルート (パスなし) のエラーは含めない */
export const toFieldErrors = (error: z.ZodError): FieldErrors => {
  // NOTE: `constructor` / `__proto__` などのキーで継承プロパティを参照しないよう Map に集めてから own プロパティとして組み立てる
  const fieldErrors = new Map<string, string[]>();
  for (const issue of error.issues) {
    if (issue.path.length === 0) continue;
    const key = issue.path.map(String).join(".");
    const messages = fieldErrors.get(key);
    if (messages) messages.push(issue.message);
    else fieldErrors.set(key, [issue.message]);
  }
  return Object.fromEntries(fieldErrors);
};

/** zod のエラーから VALIDATION_ERROR を作る */
export const validationError = (
  error: z.ZodError,
  message = "入力内容に誤りがあります",
): AppError => {
  const rootMessages = error.issues
    .filter((issue) => issue.path.length === 0)
    .map((issue) => issue.message);
  return appError(
    "VALIDATION_ERROR",
    rootMessages.length > 0 ? rootMessages.join("\n") : message,
    toFieldErrors(error),
  );
};

/** zod スキーマで検証し、失敗時は VALIDATION_ERROR の Result を返す */
export const parseInput = <S extends z.ZodType>(schema: S, input: unknown): Result<z.output<S>> => {
  const parsed = schema.safeParse(input);
  return parsed.success ? ok(parsed.data) : err(validationError(parsed.error));
};
