import { defineHandler, defineHead, type InferProps } from "void";
import { healthController } from "../src/di/container";

export const loader = defineHandler(async (c) => {
  const health = await healthController(c.env).check();
  return { health };
});

export const head = defineHead(() => ({ title: "Admin" }));

export type Props = InferProps<typeof loader>;
