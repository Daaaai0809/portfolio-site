import { appError, err, parseInput, type Result } from "@portfolio/schema";
import type { z } from "zod";

/**
 * サービスの処理を実行し、想定外の例外を INTERNAL_ERROR の Result に変換する
 * (Workers RPC では Error の独自プロパティが落ちるため、例外を投げずに Result で返す)
 */
export const runService = async <T>(fn: () => Promise<Result<T>>): Promise<Result<T>> => {
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    return err(appError("INTERNAL_ERROR", "予期しないエラーが発生しました"));
  }
};

/** 入力を pkg/schema のスキーマで検証してから処理を実行する。検証に失敗したら VALIDATION_ERROR を返す */
export const withInput = <S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  fn: (input: z.output<S>) => Promise<Result<T>>,
): Promise<Result<T>> =>
  runService(async () => {
    const parsed = parseInput(schema, input);
    return parsed.ok ? fn(parsed.data) : parsed;
  });
