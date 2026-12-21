import { defineHandler } from "void";
import type { BlogController } from "../../../src/controller/blog/blogController";
import {
  OG_IMAGE_CACHE_CONTROL,
  type OgImageController,
} from "../../../src/controller/ogImage/ogImageController";
import { createContainer } from "../../../src/di/container";
import { TOKENS } from "../../../src/di/tokens";

// NOTE: ブログ記事の OGP 画像 (/blog/:id/og.png?v=<編集日>)。公開中の記事だけを返し、存在しない・下書きは 404
//       URL に編集日を含むため、同じ URL の画像は変わらない (ブラウザ・CDN に長くキャッシュさせる)
export const GET = defineHandler(async (c) => {
  const container = createContainer(c.env, "public");
  const blog = await container
    .get<BlogController>(TOKENS.BLOG_CONTROLLER)
    .getPublishedSummary(c.req.param("id") ?? "");
  if (!blog.ok) {
    return blog.error.code === "NOT_FOUND" ? c.notFound() : c.text("Internal Server Error", 500);
  }

  const { id, title, updatedAt } = blog.data;
  const image = await container
    .get<OgImageController>(TOKENS.OG_IMAGE_CONTROLLER)
    .getBlogOgImage({ id, title, updatedAt });
  if (!image.ok) return c.text("Internal Server Error", 500);

  return c.body(image.data, 200, {
    "content-type": "image/png",
    "cache-control": OG_IMAGE_CACHE_CONTROL,
  });
});
