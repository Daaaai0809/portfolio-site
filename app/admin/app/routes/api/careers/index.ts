import { createRoute } from "honox/factory";
import { jsonResult } from "../../../controller/httpResponse";
import { careerController } from "../../../di/container";

/** 経歴を作成する (multipart/form-data) */
export const POST = createRoute(async (c) =>
  jsonResult(c, await careerController(c.env).create(await c.req.formData())),
);
