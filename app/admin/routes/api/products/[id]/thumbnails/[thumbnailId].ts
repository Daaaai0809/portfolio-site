import { defineHandler } from "void";
import { jsonResult } from "../../../../../src/controller/httpResponse";
import { productController } from "../../../../../src/di/container";

/** 登録済みのサムネイルを 1 枚削除する (エディタの「保存」を待たず、すぐに画像も消える) */
export const DELETE = defineHandler(async (c) =>
  jsonResult(
    await productController(c.env).deleteThumbnail(
      c.req.param("id") ?? "",
      c.req.param("thumbnailId") ?? "",
    ),
  ),
);
