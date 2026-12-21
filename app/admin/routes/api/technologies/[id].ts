import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { technologyController } from "../../../src/di/container";

/** 使用技術の詳細と、いまの Product の件数 (削除の確認に使う) */
export const GET = defineHandler(async (c) =>
  jsonResult(await technologyController(c.env).get(c.req.param("id") ?? "")),
);

/** 使用技術を編集する。本文は multipart/form-data (管理画面のフォーム) */
export const PUT = defineHandler(async (c) =>
  jsonResult(
    await technologyController(c.env).update(c.req.param("id") ?? "", await c.req.formData()),
  ),
);

export const DELETE = defineHandler(async (c) =>
  jsonResult(await technologyController(c.env).delete(c.req.param("id") ?? "")),
);
