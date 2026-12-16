import type {} from "hono";
import type { WebBindings } from "./bindings";

declare global {
  interface Env extends WebBindings {}
}

declare module "hono" {
  interface Env {
    Variables: {};
    Bindings: globalThis.Env;
  }
}
