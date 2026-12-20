import { defineHandler, defineHead, type InferProps } from "void";
import { parseListQuery } from "../../src/controller/blog/blogParams";
import { blogController, tagController } from "../../src/di/container";

export const loader = defineHandler(async (c) => {
  const params = new URL(c.req.url).searchParams;
  const [blogs, tags] = await Promise.all([
    blogController(c.env).list(params),
    tagController(c.env).list(),
  ]);
  return { blogs, tags, query: parseListQuery(params) };
});

export const head = defineHead(() => ({ title: "ブログ | Portfolio Admin" }));

export type Props = InferProps<typeof loader>;
