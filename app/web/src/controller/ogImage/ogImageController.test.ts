import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IOgImageInteractor } from "../../usecase/ogImage";
import { OgImageController } from "./ogImageController";

const input = {
  id: "019b2c3d-4e5f-7a1b-8c2d-3e4f5a6b7c8d",
  title: "タイトル",
  updatedAt: new Date("2026-12-17T10:00:00Z"),
};
const interactor: IOgImageInteractor = {
  getBlogOgImage: async () => ok(new Uint8Array([1])),
  getProductOgImage: async () => ok(new Uint8Array([2])),
};

describe("OgImageController", () => {
  test("public は OGP 画像を取得できる", async () => {
    const controller = new OgImageController(interactor, "public");
    for (const result of [
      await controller.getBlogOgImage(input),
      await controller.getProductOgImage(input),
    ]) {
      expect(result.ok).toBe(true);
    }
  });

  test("admin は FORBIDDEN", async () => {
    const controller = new OgImageController(interactor, "admin");
    for (const result of [
      await controller.getBlogOgImage(input),
      await controller.getProductOgImage(input),
    ]) {
      expect(!result.ok && result.error.code).toBe("FORBIDDEN");
    }
  });

  test("生成の失敗 (例外) は INTERNAL_ERROR", async () => {
    const failing: IOgImageInteractor = {
      ...interactor,
      getBlogOgImage: async () => {
        throw new Error("フォントを取得できませんでした");
      },
    };
    const result = await new OgImageController(failing, "public").getBlogOgImage(input);
    expect(!result.ok && result.error.code).toBe("INTERNAL_ERROR");
  });
});
