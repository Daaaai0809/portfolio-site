import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IAuthInteractor } from "../../usecase/auth/authInteractor";
import { AuthController } from "./authController";

describe("AuthController", () => {
  test("トークンを Usecase に渡し、結果を返す", async () => {
    const tokens: (string | undefined)[] = [];
    const interactor: IAuthInteractor = {
      authenticate: async (token) => {
        tokens.push(token);
        return ok({ login: "Daaaai0809", email: "a@example.com" });
      },
    };
    const result = await new AuthController(interactor).authenticate("jwt");
    expect(result.ok).toBe(true);
    expect(tokens).toEqual(["jwt"]);
  });

  test("想定外の例外は INTERNAL_ERROR", async () => {
    const interactor: IAuthInteractor = {
      authenticate: async () => {
        throw new Error("network");
      },
    };
    const result = await new AuthController(interactor).authenticate("jwt");
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
