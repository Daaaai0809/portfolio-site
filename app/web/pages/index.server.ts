import { defineHandler, defineHead, type InferProps } from "void";
import type { BlogCarouselItem } from "../src/components/blog/blog-carousel/blog-carousel";
import type { ProductCarouselItem } from "../src/components/product/product-carousel/product-carousel";
import type { CareerTimelineItem } from "../src/components/career/career-timeline/career-timeline";
import type { BlogController } from "../src/controller/blog/blogController";
import type { CareerController } from "../src/controller/career/careerController";
import type { ProductController } from "../src/controller/product/productController";
import type { ProfileOrgController } from "../src/controller/profileOrg/profileOrgController";
import { createContainer } from "../src/di/container";
import { TOKENS } from "../src/di/tokens";
import { pageHead } from "../src/lib/page-ogp";

/** Home に表示するブログ・Product の件数 (投稿日の新しい順) */
const LATEST_COUNT = 5;

export const loader = defineHandler(async (c) => {
  const container = createContainer(c.env, "public");
  const [profileOrg, careers, blogs, products] = await Promise.all([
    container.get<ProfileOrgController>(TOKENS.PROFILE_ORG_CONTROLLER).get(),
    container.get<CareerController>(TOKENS.CAREER_CONTROLLER).list(),
    // NOTE: 一覧の並びの既定は投稿日の降順。公開サイトは公開済みだけを返す。
    //       1 ページの件数は 20 / 50 / 100 しか指定できないため、最初のページ (20 件) から先頭の 5 件を使う
    container.get<BlogController>(TOKENS.BLOG_CONTROLLER).list({ page: 1 }),
    // NOTE: ブログと同じく、最初のページ (公開済み・投稿日の降順) から先頭の 5 件を使う
    container.get<ProductController>(TOKENS.PRODUCT_CONTROLLER).list({ page: 1 }),
  ]);
  return {
    // NOTE: 所属が未登録・取得に失敗したときは空にし、About の所属の行を表示しない (ページ全体はエラーにしない)
    currentOrg: profileOrg.ok ? profileOrg.data.currentOrg : "",
    // NOTE: 取得に失敗したときは null にし、経歴のセクションにだけメッセージを出す (ページ全体はエラーにしない)。
    //       island (CareerTimeline) の props にするため、表示に使う項目だけのプレーンな値にする (Date を含めない)
    careers: careers.ok
      ? careers.data.map(
          ({ id, iconUrl, organization, department, summary, startDate, endDate }) =>
            ({
              id,
              iconUrl,
              organization,
              department,
              summary,
              startDate,
              endDate,
            }) satisfies CareerTimelineItem,
        )
      : null,
    // NOTE: 経歴と同じく、失敗したときは null にしてブログのセクションにだけメッセージを出す
    blogs: blogs.ok
      ? blogs.data.items
          .slice(0, LATEST_COUNT)
          .map(
            ({ id, title, ogImagePath }) =>
              ({ id, title, image: ogImagePath }) satisfies BlogCarouselItem,
          )
      : null,
    products: products.ok
      ? products.data.items
          .slice(0, LATEST_COUNT)
          .map(
            ({ id, title, thumbnailUrl }) =>
              ({ id, title, thumbnailUrl }) satisfies ProductCarouselItem,
          )
      : null,
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead((c) => pageHead("home", c.req.url));
