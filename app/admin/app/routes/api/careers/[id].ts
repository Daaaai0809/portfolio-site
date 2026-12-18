import { createRoute } from "honox/factory";
import { jsonResult } from "../../../controller/httpResponse";
import { careerController } from "../../../di/container";

/** 経歴を編集する (multipart/form-data) */
export const PUT = createRoute(async (c) =>
  jsonResult(
    c,
    await careerController(c.env).update(c.req.param("id") ?? "", await c.req.formData()),
  ),
);

/** 経歴を削除する */
export const DELETE = createRoute(async (c) =>
  jsonResult(c, await careerController(c.env).delete(c.req.param("id") ?? "")),
);
