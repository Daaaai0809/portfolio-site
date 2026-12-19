import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { tagController } from "../../../src/di/container";

/** タグを作成する。本文は `{ "name": string }` */
export const POST = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await tagController(c.env).create(body));
});
