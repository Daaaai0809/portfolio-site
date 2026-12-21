import { extractHeadings, extractLinkCardUrls, toTocTree } from "@portfolio/markdown";
import { defineHandler, defineHead, type InferProps } from "void";
import type { BlogSideListItem } from "../../src/components/blog/blog-side-list/blog-side-list";
import type { BlogController } from "../../src/controller/blog/blogController";
import type { LinkCardController } from "../../src/controller/linkCard/linkCardController";
import { createContainer } from "../../src/di/container";
import { TOKENS } from "../../src/di/tokens";
import { getLinkCardsInChunks } from "../../src/lib/link-cards";
import { PROFILE } from "../../src/lib/profile";

// NOTE: ブログの記事 (/blog/:id)。公開中の記事だけを返し、存在しない・下書きは 404。表示のたびに閲覧数を 1 増やす (bot は除く)
export const loader = defineHandler(async (c) => {
  const container = createContainer(c.env, "public");
  const blogController = container.get<BlogController>(TOKENS.BLOG_CONTROLLER);
  const [blog, others] = await Promise.all([
    blogController.get(c.req.param("id") ?? "", { userAgent: c.req.header("user-agent") }),
    // NOTE: 左に並べるほかの記事。投稿日の新しい順に、1 回で取れる最大の件数 (100 件) まで出す
    blogController.list({ page: 1, perPage: 100, sort: "publishedAt", order: "desc" }),
  ]);
  if (!blog.ok) {
    if (blog.error.code === "NOT_FOUND") return c.notFound();
    throw new Error(`ブログを取得できませんでした: ${blog.error.code}`);
  }

  const { id, title, publishedAt, updatedAt, views, tags, body, ogImagePath } = blog.data;
  // NOTE: 本文の「URL だけの行」のリンクカードの OGP。取れなかった URL は URL だけのカードで表示する (ページはエラーにしない)
  const linkCardController = container.get<LinkCardController>(TOKENS.LINK_CARD_CONTROLLER);
  const linkCards = await getLinkCardsInChunks(
    (urls) => linkCardController.getLinkCards(urls),
    extractLinkCardUrls(body),
  );

  return {
    blog: {
      id,
      title,
      publishedAt: publishedAt?.toISOString() ?? null,
      updatedAt: updatedAt.toISOString(),
      views,
      tags: tags.map(({ id, name }) => ({ id, name })),
      body,
    },
    // NOTE: 取れなくても記事は出す (一覧を出さない)。いまの記事は除く
    others: others.ok
      ? others.data.items
          .filter((item) => item.id !== id)
          .map(
            (item) =>
              ({
                id: item.id,
                title: item.title,
                publishedAt: item.publishedAt?.toISOString() ?? null,
              }) satisfies BlogSideListItem,
          )
      : [],
    // NOTE: 本文の h1〜h3 の目次 (本文の HTML の見出しの id と同じ id を使う)
    toc: toTocTree(extractHeadings(body, 3)),
    linkCards,
    // NOTE: og:image は絶対 URL にする
    ogImageUrl: new URL(ogImagePath, c.req.url).href,
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>((c, { blog, ogImageUrl }) => {
  const title = `${blog.title} | ${PROFILE.name}`;
  return {
    title,
    meta: [
      { property: "og:type", content: "article" },
      { property: "og:title", content: blog.title },
      { property: "og:url", content: new URL(c.req.url).origin + c.req.path },
      { property: "og:image", content: ogImageUrl },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
});
