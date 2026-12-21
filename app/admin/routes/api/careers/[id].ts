import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { careerController } from "../../../src/di/container";

/** 経歴を編集する。本文は multipart/form-data (管理画面のフォーム) */
export const PUT = defineHandler(async (c) =>
  jsonResult(await careerController(c.env).update(c.req.param("id") ?? "", await c.req.formData())),
);

export const DELETE = defineHandler(async (c) =>
  jsonResult(await careerController(c.env).delete(c.req.param("id") ?? "")),
);
