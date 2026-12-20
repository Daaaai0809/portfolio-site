import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IHealthInteractor } from "../../usecase/health/healthInteractor";
import { HealthController } from "./healthController";

const interactor = (check: IHealthInteractor["check"]): IHealthInteractor => ({ check });
const pong = async () => ok({ message: "pong" as const, db: true, at: "2026-12-21T00:00:00.000Z" });

describe("HealthController", () => {
  test("admin は疎通確認を呼べる", async () => {
    const result = await new HealthController(interactor(pong), "admin").check();
    expect(result.ok).toBe(true);
  });

  test("public は FORBIDDEN", async () => {
    const result = await new HealthController(interactor(pong), "public").check();
    expect(!result.ok && result.error.code).toBe("FORBIDDEN");
  });

  test("DB が応答しない (例外) は INTERNAL_ERROR", async () => {
    const result = await new HealthController(
      interactor(async () => {
        throw new Error("D1 に接続できません");
      }),
      "admin",
    ).check();
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
