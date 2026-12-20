import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { blogController } from "../../../src/di/container";

/** ブログを編集する (すべての項目とタグを置き換える)。本文は `{ title, body, status, tagIds }` */
export const PUT = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await blogController(c.env).update(c.req.param("id") ?? "", body));
});

export const DELETE = defineHandler(async (c) =>
  jsonResult(await blogController(c.env).delete(c.req.param("id") ?? "")),
);
