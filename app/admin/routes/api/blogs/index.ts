import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { blogController } from "../../../src/di/container";

/** ブログを作成する。本文は `{ title, body, status, tagIds }` */
export const POST = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await blogController(c.env).create(body));
});
