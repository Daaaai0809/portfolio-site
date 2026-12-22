import { defineHandler } from "void";
import type { BlogController } from "../../src/controller/blog/blogController";
import { createContainer } from "../../src/di/container";
import { TOKENS } from "../../src/di/tokens";
import { blogListFeed, FEED_HEADERS, FEED_LIST_QUERY } from "../../src/lib/feed";

// NOTE: ブログの一覧の RSS (/blog/feed.xml)。公開中の記事を新しい順に 20 件、本文なしで返す
export const GET = defineHandler(async (c) => {
  const blogs = await createContainer(c.env, "public")
    .get<BlogController>(TOKENS.BLOG_CONTROLLER)
    .list(FEED_LIST_QUERY);
  if (!blogs.ok) return c.text("Internal Server Error", 500);

  return c.body(blogListFeed(blogs.data.items, new URL(c.req.url).origin), 200, FEED_HEADERS);
});
