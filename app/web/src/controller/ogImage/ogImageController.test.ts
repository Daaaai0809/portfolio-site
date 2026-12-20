import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IOgImageInteractor } from "../../usecase/ogImage/ogImageInteractor";
import { OgImageController } from "./ogImageController";

const input = {
  id: "019b2c3d-4e5f-7a1b-8c2d-3e4f5a6b7c8d",
  title: "タイトル",
  updatedAt: new Date("2026-12-17T10:00:00Z"),
};
const interactor: IOgImageInteractor = {
  getBlogOgImage: async () => ok(new Uint8Array([1])),
};

describe("OgImageController", () => {
  test("public は OGP 画像を取得できる", async () => {
    const result = await new OgImageController(interactor, "public").getBlogOgImage(input);
    expect(result.ok).toBe(true);
  });

  test("admin は FORBIDDEN", async () => {
    const result = await new OgImageController(interactor, "admin").getBlogOgImage(input);
    expect(!result.ok && result.error.code).toBe("FORBIDDEN");
  });

  test("生成の失敗 (例外) は INTERNAL_ERROR", async () => {
    const failing: IOgImageInteractor = {
      getBlogOgImage: async () => {
        throw new Error("フォントを取得できませんでした");
      },
    };
    const result = await new OgImageController(failing, "public").getBlogOgImage(input);
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
