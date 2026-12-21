import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { technologyController } from "../../../src/di/container";

/** 使用技術を作成する。本文は multipart/form-data (管理画面のフォーム) */
export const POST = defineHandler(async (c) =>
  jsonResult(await technologyController(c.env).create(await c.req.formData())),
);
