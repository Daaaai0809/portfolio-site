import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { careerController } from "../../../src/di/container";

/** 経歴を作成する。本文は multipart/form-data (管理画面のフォーム) */
export const POST = defineHandler(async (c) =>
  jsonResult(await careerController(c.env).create(await c.req.formData())),
);
