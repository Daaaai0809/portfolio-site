import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { productController } from "../../../src/di/container";

/** Product を作成する。本文は multipart/form-data (管理画面のエディタ) */
export const POST = defineHandler(async (c) =>
  jsonResult(await productController(c.env).create(await c.req.formData())),
);
