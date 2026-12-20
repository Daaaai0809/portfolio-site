import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { ILinkCardInteractor } from "../../usecase/linkCard/linkCardInteractor";
import { LinkCardController } from "./linkCardController";

const interactor: ILinkCardInteractor = {
  getLinkCards: async (urls) => ok(Object.fromEntries(urls.map((url) => [url, { url }]))),
};

describe("LinkCardController", () => {
  test.each(["public", "admin"] as const)("%s はリンクカードを取得できる", async (audience) => {
    const result = await new LinkCardController(interactor, audience).getLinkCards([
      "https://example.com/",
    ]);
    expect(result.ok).toBe(true);
  });

  test("想定外の例外は INTERNAL_ERROR", async () => {
    const failing: ILinkCardInteractor = {
      getLinkCards: async () => {
        throw new Error("失敗");
      },
    };
    const result = await new LinkCardController(failing, "admin").getLinkCards([]);
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
