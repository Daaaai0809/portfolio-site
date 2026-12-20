import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { appError, err, ok } from "@portfolio/schema";
import type { IHealthRepository } from "../../domain/health/healthRepository";
import { HealthInteractor } from "./healthInteractor";

describe("HealthInteractor", () => {
  test("web の応答を返す", async () => {
    const status = { message: "pong" as const, db: true, at: "2026-12-21T00:00:00.000Z" };
    const repository: IHealthRepository = { check: async () => ok(status) };
    expect(await new HealthInteractor(repository).check()).toEqual(ok(status));
  });

  test("web に接続できなければ、そのエラーを返す", async () => {
    const failure = err(
      appError("INTERNAL_ERROR", "web Worker (AdminService) の呼び出しに失敗しました"),
    );
    const repository: IHealthRepository = { check: async () => failure };
    expect(await new HealthInteractor(repository).check()).toEqual(failure);
  });
});
