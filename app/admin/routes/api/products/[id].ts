import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { productController } from "../../../src/di/container";

/** Product を編集する (すべての項目と使用技術を置き換える)。本文は multipart/form-data (管理画面のエディタ) */
export const PUT = defineHandler(async (c) =>
  jsonResult(
    await productController(c.env).update(c.req.param("id") ?? "", await c.req.formData()),
  ),
);

export const DELETE = defineHandler(async (c) =>
  jsonResult(await productController(c.env).delete(c.req.param("id") ?? "")),
);
