import { defineMiddleware } from "void";
import {
  ACCESS_JWT_HEADER,
  AccessForbiddenError,
  AccessUnauthorizedError,
  authenticate,
  readAccessConfig,
} from "../src/lib/access";

// NOTE: PoC (#72)。既存の app/admin の accessAuth を Void の global middleware に移したもの
export default defineMiddleware(async (c, next) => {
  if (import.meta.env.DEV) {
    c.set("accessUser", { login: c.env.ALLOWED_GITHUB_LOGIN, email: "dev@localhost" });
    return next();
  }
  try {
    c.set(
      "accessUser",
      await authenticate(c.req.header(ACCESS_JWT_HEADER), readAccessConfig(c.env)),
    );
  } catch (e) {
    if (e instanceof AccessUnauthorizedError) return c.text("401 Unauthorized", 401);
    if (e instanceof AccessForbiddenError) return c.text("403 Forbidden", 403);
    throw e;
  }
  return next();
});
