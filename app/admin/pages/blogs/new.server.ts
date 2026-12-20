import { defineHandler, defineHead, type InferProps } from "void";
import { tagController } from "../../src/di/container";

export const loader = defineHandler(async (c) => {
  const tags = await tagController(c.env).list();
  return { tags };
});

export const head = defineHead(() => ({ title: "ブログを書く | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
