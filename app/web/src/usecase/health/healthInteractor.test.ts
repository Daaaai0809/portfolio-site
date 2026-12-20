import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import type { IHealthRepository } from "../../domain/health/healthRepository";
import { HealthInteractor } from "./healthInteractor";

describe("HealthInteractor", () => {
  test("DB が応答すれば pong を返す", async () => {
    const repository: IHealthRepository = { ping: async () => {} };
    const result = await new HealthInteractor(repository).check();

    expect(result.ok && result.data.message).toBe("pong");
    expect(result.ok && result.data.db).toBe(true);
    expect(result.ok && !Number.isNaN(Date.parse(result.data.at))).toBe(true);
  });

  test("DB が応答しなければ例外を投げる (Controller で INTERNAL_ERROR にする)", async () => {
    const repository: IHealthRepository = {
      ping: async () => {
        throw new Error("D1 に接続できません");
      },
    };
    await expect(new HealthInteractor(repository).check()).rejects.toThrow();
  });
});
