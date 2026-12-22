import { extractLinkCardUrls } from "@portfolio/markdown";
import type { LinkCards } from "@portfolio/schema";
import { defineHandler, defineHead, type InferProps } from "void";
import type { ProductDetailItem } from "../../src/components/product/product-detail/product-detail";
import type { LinkCardController } from "../../src/controller/linkCard/linkCardController";
import type { ProductController } from "../../src/controller/product/productController";
import { createContainer } from "../../src/di/container";
import { TOKENS } from "../../src/di/tokens";
import { getLinkCardsInChunks } from "../../src/lib/link-cards";
import { toOgDescription } from "../../src/lib/og-description";
import { ogMeta } from "../../src/lib/og-meta";
import { PROFILE } from "../../src/lib/profile";

export const loader = defineHandler(async (c) => {
  const container = createContainer(c.env, "public");
  // NOTE: 公開済みだけを返す (存在しない・下書き・UUID でない id は NOT_FOUND)。閲覧数を 1 増やす (bot は除く)
  const product = await container
    .get<ProductController>(TOKENS.PRODUCT_CONTROLLER)
    .get(c.req.param("id") ?? "", { userAgent: c.req.header("user-agent") });
  if (!product.ok) {
    if (product.error.code === "NOT_FOUND") return c.notFound();
    // NOTE: 読み込めなかったときは、ページの中にメッセージを出す (応答は 500)
    c.status(500);
    return { product: null, linkCards: {} satisfies LinkCards, ogp: null };
  }

  // NOTE: 概要の「URL だけの行」のリンクカードの OGP。1 回の取得の上限ごとに分けて取得する
  //       取得できなかった URL は URL / ホスト名だけのリンクカードで表示する
  const linkCardController = container.get<LinkCardController>(TOKENS.LINK_CARD_CONTROLLER);
  const linkCards = await getLinkCardsInChunks(
    (urls) => linkCardController.getLinkCards(urls),
    extractLinkCardUrls(product.data.summary),
  );

  const {
    id,
    title,
    thumbnails,
    technologies,
    publishedAt,
    updatedAt,
    views,
    summary,
    ogImagePath,
  } = product.data;
  return {
    product: {
      id,
      title,
      thumbnailUrls: thumbnails.map(({ url }) => url),
      technologies: technologies.map(({ id, name, iconUrl }) => ({ id, name, iconUrl })),
      // NOTE: 公開済みなら投稿日はある。念のため、ない場合は編集日にする
      publishedAt: (publishedAt ?? updatedAt).toISOString(),
      updatedAt: updatedAt.toISOString(),
      views,
      summary,
    } satisfies ProductDetailItem,
    linkCards,
    ogp: { description: toOgDescription(summary), imagePath: ogImagePath },
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>((c, { product, ogp }) => {
  if (!product || !ogp) return { title: `Product | ${PROFILE.name}` };
  return {
    title: `${product.title} | ${PROFILE.name}`,
    meta: ogMeta({
      type: "article",
      title: product.title,
      description: ogp.description,
      pageUrl: c.req.url,
      imagePath: ogp.imagePath,
    }),
  };
});
