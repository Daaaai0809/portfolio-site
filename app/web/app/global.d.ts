import type {} from "hono";

declare global {
  interface Env {
    DB: D1Database;
    BUCKET: R2Bucket;
  }
}

declare module "hono" {
  interface Env {
    Variables: {};
    Bindings: globalThis.Env;
  }
}
