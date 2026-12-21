import { appError, err } from "@portfolio/schema";
import { defineMiddleware } from "void";
import { jsonResult } from "../../src/controller/httpResponse";
import { isSameOriginRequest } from "../../src/lib/csrf";

/** admin の API: 別のオリジンから送られた状態を変えるリクエストを拒否する (CSRF 対策) */
export default defineMiddleware(async (c, next) => {
  if (!isSameOriginRequest(c.req.raw)) {
    return jsonResult(err(appError("FORBIDDEN", "別のサイトからのリクエストは受け付けません")));
  }
  await next();
});
