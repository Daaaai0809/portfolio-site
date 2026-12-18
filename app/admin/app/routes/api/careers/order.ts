import { createRoute } from "honox/factory";
import { jsonResult } from "../../../controller/httpResponse";
import { careerController } from "../../../di/container";

/** 経歴を並べ替える。body: `{ "ids": string[] }` (表示順に並べたすべての経歴の ID) */
export const PUT = createRoute(async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  return jsonResult(c, await careerController(c.env).reorder(body));
});
