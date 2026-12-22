import "reflect-metadata";
import { describe, expect, test } from "bun:test";
import { ok } from "@portfolio/schema";
import type { IMediaInteractor } from "../../usecase/media";
import type { Audience } from "../baseController";
import { MediaController } from "./mediaController";

// NOTE: Usecase はモックにし、呼び出し元ごとに呼べるメソッドを確かめる
const setup = (audience: Audience) => {
  const calls: string[] = [];
  const interactor: IMediaInteractor = {
    uploadImage: async () => {
      calls.push("uploadImage");
      return ok({ key: "careers/x.png", url: "https://cdn.example.com/careers/x.png" });
    },
    uploadProductThumbnail: async () => {
      calls.push("uploadProductThumbnail");
      return ok({ key: "product/x.png", url: "https://cdn.example.com/product/x.png" });
    },
    uploadMedia: async () => {
      calls.push("uploadMedia");
      return ok({ key: "blogs/x.mp4", url: "https://cdn.example.com/blogs/x.mp4" });
    },
    deleteImage: async () => {
      calls.push("deleteImage");
      return ok(null);
    },
  };
  return { controller: new MediaController(interactor, audience), calls };
};

const IMAGE = { kind: "careers", contentType: "image/png", data: new ArrayBuffer(1) } as const;
const THUMBNAIL = {
  productId: "0193b2c4-0000-7000-8000-000000000001",
  contentType: "image/png",
  data: new ArrayBuffer(1),
} as const;
const MEDIA = {
  kind: "blogs",
  contentType: "video/mp4",
  size: 1,
  data: new ReadableStream<Uint8Array>(),
} as const;

describe("MediaController", () => {
  test("admin は保存・削除を呼べる", async () => {
    const { controller, calls } = setup("admin");
    expect((await controller.uploadImage(IMAGE)).ok).toBe(true);
    expect((await controller.uploadProductThumbnail(THUMBNAIL)).ok).toBe(true);
    expect((await controller.uploadMedia(MEDIA)).ok).toBe(true);
    expect((await controller.deleteImage("careers/x.png")).ok).toBe(true);
    expect(calls).toEqual(["uploadImage", "uploadProductThumbnail", "uploadMedia", "deleteImage"]);
  });

  test("public はどれも FORBIDDEN (Usecase を呼ばない)", async () => {
    const { controller, calls } = setup("public");
    for (const result of [
      await controller.uploadImage(IMAGE),
      await controller.uploadProductThumbnail(THUMBNAIL),
      await controller.uploadMedia(MEDIA),
      await controller.deleteImage(null),
    ]) {
      expect(!result.ok && result.error.code).toBe("FORBIDDEN");
    }
    expect(calls).toEqual([]);
  });
});
