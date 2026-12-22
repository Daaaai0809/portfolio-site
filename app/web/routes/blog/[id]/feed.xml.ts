import { defineHandler } from "void";
import type { BlogController } from "../../../src/controller/blog/blogController";
import { createContainer } from "../../../src/di/container";
import { TOKENS } from "../../../src/di/tokens";
import { blogFeed, FEED_HEADERS } from "../../../src/lib/feed";

// NOTE: ブログの記事の RSS (/blog/:id/feed.xml)。本文の全文を載せる。存在しない・下書きは 404。閲覧数は増やさない
export const GET = defineHandler(async (c) => {
  const blog = await createContainer(c.env, "public")
    .get<BlogController>(TOKENS.BLOG_CONTROLLER)
    .getPublishedContent(c.req.param("id") ?? "");
  if (!blog.ok) {
    return blog.error.code === "NOT_FOUND" ? c.notFound() : c.text("Internal Server Error", 500);
  }

  return c.body(blogFeed(blog.data, new URL(c.req.url).origin), 200, FEED_HEADERS);
});
