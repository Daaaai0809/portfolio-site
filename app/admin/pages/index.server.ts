import { defineHandler, defineHead, type InferProps } from "void";
import { callWeb } from "../src/lib/web-client";

export const loader = defineHandler(async (c) => {
  const health = await callWeb(c.env, (web) => web.ping());
  return { health };
});

export const head = defineHead(() => ({ title: "Admin" }));

export type Props = InferProps<typeof loader>;
