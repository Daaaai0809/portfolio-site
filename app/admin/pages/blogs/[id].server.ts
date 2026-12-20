import { defineHandler, defineHead, type InferProps } from "void";
import { blogController, tagController } from "../../src/di/container";

export const loader = defineHandler(async (c) => {
  const [blog, tags] = await Promise.all([
    blogController(c.env).get(c.req.param("id") ?? ""),
    tagController(c.env).list(),
  ]);
  return { blog, tags };
});

export const head = defineHead(() => ({ title: "ブログを編集 | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
