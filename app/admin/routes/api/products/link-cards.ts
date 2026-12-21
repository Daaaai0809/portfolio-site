import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { productController } from "../../../src/di/container";

/** 概要のプレビューに表示するリンクカードの OGP。本文は `{ "urls": string[] }` */
export const POST = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await productController(c.env).linkCards(body));
});
