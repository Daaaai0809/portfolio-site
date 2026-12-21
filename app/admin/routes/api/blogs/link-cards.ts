import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { blogController } from "../../../src/di/container";

/** 本文のプレビューに表示するリンクカードの OGP。本文は `{ "urls": string[] }` */
export const POST = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await blogController(c.env).linkCards(body));
});
