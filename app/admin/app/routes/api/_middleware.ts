import { csrf } from "hono/csrf";
import { createRoute } from "honox/factory";

// NOTE: API は Access のセッション (Cookie) で認証されるため、ほかのサイトからのリクエスト (CSRF) を Origin で拒否する
export default createRoute(csrf());
