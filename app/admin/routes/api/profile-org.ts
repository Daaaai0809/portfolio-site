import { defineHandler } from "void";
import { jsonResult } from "../../src/controller/httpResponse";
import { profileOrgController } from "../../src/di/container";

/** 現在の所属 (公開サイトの Home の About に表示する) */
export const GET = defineHandler(async (c) => jsonResult(await profileOrgController(c.env).get()));

/** 現在の所属を保存する。本文は `{ "currentOrg": string }` (空は未登録と同じ扱い) */
export const PUT = defineHandler(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(await profileOrgController(c.env).update(body));
});
