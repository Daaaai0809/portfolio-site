import { defineHandler } from "void";
import { jsonResult } from "../../../src/controller/httpResponse";
import { careerController } from "../../../src/di/container";

/** 経歴を並べ替える。本文は `{ "ids": string[] }` (表示順に並べたすべての経歴の ID) */
export const PUT = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await careerController(c.env).reorder(body));
});
