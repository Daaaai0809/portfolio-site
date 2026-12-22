import { defineHandler } from "void";
import {
  OG_IMAGE_CACHE_CONTROL,
  type OgImageController,
} from "../../../src/controller/ogImage/ogImageController";
import type { ProductController } from "../../../src/controller/product/productController";
import { createContainer } from "../../../src/di/container";
import { TOKENS } from "../../../src/di/tokens";

// NOTE: Product の OGP 画像 (/products/:id/og.png?v=<編集日>)。公開中の Product だけを返し、存在しない・下書きは 404
//       URL に編集日を含むため、同じ URL の画像は変わらない (ブラウザ・CDN に長くキャッシュさせる)
export const GET = defineHandler(async (c) => {
  const container = createContainer(c.env, "public");
  const product = await container
    .get<ProductController>(TOKENS.PRODUCT_CONTROLLER)
    .getPublishedSummary(c.req.param("id") ?? "");
  if (!product.ok) {
    return product.error.code === "NOT_FOUND" ? c.notFound() : c.text("Internal Server Error", 500);
  }

  const { id, title, updatedAt } = product.data;
  const image = await container
    .get<OgImageController>(TOKENS.OG_IMAGE_CONTROLLER)
    .getProductOgImage({ id, title, updatedAt });
  if (!image.ok) return c.text("Internal Server Error", 500);

  return c.body(image.data, 200, {
    "content-type": "image/png",
    "cache-control": OG_IMAGE_CACHE_CONTROL,
  });
});
