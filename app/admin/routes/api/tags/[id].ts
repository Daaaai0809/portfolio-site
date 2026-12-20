import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { tagController } from "../../../src/di/container";

/** タグの詳細と、いまのブログの件数 (削除の確認に使う) */
export const GET = defineHandler(async (c) =>
  jsonResult(await tagController(c.env).get(c.req.param("id") ?? "")),
);

/** タグ名を変更する。本文は `{ "name": string }` */
export const PUT = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await tagController(c.env).update(c.req.param("id") ?? "", body));
});

export const DELETE = defineHandler(async (c) =>
  jsonResult(await tagController(c.env).delete(c.req.param("id") ?? "")),
);
