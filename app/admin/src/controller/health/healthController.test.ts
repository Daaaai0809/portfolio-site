import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IHealthInteractor } from "../../usecase/health/healthInteractor";
import { HealthController } from "./healthController";

describe("HealthController", () => {
  test("疎通確認の結果を返す", async () => {
    const status = { message: "pong" as const, db: true, at: "2026-12-21T00:00:00.000Z" };
    const interactor: IHealthInteractor = { check: async () => ok(status) };
    expect(await new HealthController(interactor).check()).toEqual(ok(status));
  });

  test("想定外の例外は INTERNAL_ERROR", async () => {
    const interactor: IHealthInteractor = {
      check: async () => {
        throw new Error("失敗");
      },
    };
    const result = await new HealthController(interactor).check();
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
