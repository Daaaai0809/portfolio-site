import { defineHandler, defineHead, type InferProps } from "void";
import type { BlogListItem } from "../../src/components/blog/shared/types";
import type { BlogTagFilterItem } from "../../src/components/blog/blog-list-form/blog-list-form";
import type { BlogController } from "../../src/controller/blog/blogController";
import { parseListQuery, toListQuery } from "../../src/controller/blog/blogParams";
import type { TagController } from "../../src/controller/tag/tagController";
import { createContainer } from "../../src/di/container";
import { TOKENS } from "../../src/di/tokens";
import { feedHeadLink } from "../../src/lib/feed";
import { BLOG_FEED_PATH } from "../../src/lib/feed-path";
import { PAGE_OGP, pageHead } from "../../src/lib/page-ogp";

// NOTE: ブログの一覧 (/blog)。q (タイトルの部分一致)・tag (複数、すべてを含む)・page・perPage・sort・order で検索する
export const loader = defineHandler(async (c) => {
  const params = new URL(c.req.url).searchParams;
  const container = createContainer(c.env, "public");
  const [blogs, tags] = await Promise.all([
    container.get<BlogController>(TOKENS.BLOG_CONTROLLER).list(toListQuery(params)),
    container.get<TagController>(TOKENS.TAG_CONTROLLER).list(),
  ]);
  if (!blogs.ok) {
    // NOTE: 一覧が取れないときはエラーのページにする (検索条件の不正な値は既定値に丸めるため、ここには来ない)
    throw new Error(`ブログの一覧を取得できませんでした: ${blogs.error.code}`);
  }
  const { items, page, perPage, total, totalPages } = blogs.data;
  const { status: _status, ...query } = parseListQuery(params);
  return {
    query: { ...query, page, perPage },
    blogs: {
      // NOTE: 表示に使う項目だけのプレーンな値にする (日時は ISO 8601 の文字列)
      items: items.map(
        ({ id, title, publishedAt, updatedAt, views, tags }) =>
          ({
            id,
            title,
            publishedAt: publishedAt?.toISOString() ?? null,
            updatedAt: updatedAt.toISOString(),
            views,
            tags: tags.map(({ id, name }) => ({ id, name })),
          }) satisfies BlogListItem,
      ),
      total,
      totalPages,
    },
    // NOTE: タグが取れなくても一覧は出す (タグの絞り込みだけを出さない)
    tags: tags.ok
      ? tags.data.map(
          ({ id, name, blogCount }) => ({ id, name, blogCount }) satisfies BlogTagFilterItem,
        )
      : [],
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead((c) => ({
  ...pageHead("blog", c.req.url),
  link: [feedHeadLink(BLOG_FEED_PATH, PAGE_OGP.blog.title)],
}));
