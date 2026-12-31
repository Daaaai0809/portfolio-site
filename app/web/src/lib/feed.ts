import { markdownToFeedHtml } from "@portfolio/markdown";
import { BLOG_LIST_PATH, blogPath } from "../components/blog/shared/blog-path";
import { BLOG_FEED_PATH, blogFeedPath } from "./feed-path";
import { PAGE_OGP } from "./page-ogp";
import { PROFILE } from "./profile";
import { type RssItem, toRssXml } from "./rss";

/** フィードの応答のヘッダー。公開・編集・非公開は、キャッシュの期限 (10 分) が切れると反映される */
export const FEED_HEADERS = {
  "content-type": "application/rss+xml; charset=utf-8",
  "cache-control": "public, max-age=600",
} as const;

/** 一覧のフィードに載せるもの (投稿日の新しい順に最新 20 件) */
export const FEED_LIST_QUERY = {
  page: 1,
  perPage: 20,
  sort: "publishedAt",
  order: "desc",
} as const;

export type BlogFeedEntry = {
  id: string;
  title: string;
  publishedAt: Date | null;
  tags: readonly { name: string }[];
};

const toRssItem = ({ id, title, publishedAt, tags }: BlogFeedEntry, origin: string): RssItem => ({
  title,
  url: origin + blogPath(id),
  publishedAt,
  categories: tags.map(({ name }) => name),
});

/** ブログの一覧のフィード (本文は載せず、要約があれば載せる) */
export const blogListFeed = (
  blogs: readonly (BlogFeedEntry & { summary: string | null })[],
  origin: string,
): string =>
  toRssXml({
    title: PAGE_OGP.blog.title,
    description: PAGE_OGP.blog.description,
    url: origin + BLOG_LIST_PATH,
    feedUrl: origin + BLOG_FEED_PATH,
    items: blogs.map((blog) => ({
      ...toRssItem(blog, origin),
      description: blog.summary ?? undefined,
    })),
  });

/** ブログの記事のフィード (その記事 1 件だけを、本文の全文つきで載せる) */
export const blogFeed = (blog: BlogFeedEntry & { body: string }, origin: string): string => {
  const item = toRssItem(blog, origin);
  return toRssXml({
    title: `${blog.title} | ${PROFILE.name}`,
    description: `${PROFILE.name} が書いたブログ記事「${blog.title}」です。`,
    url: item.url,
    feedUrl: origin + blogFeedPath(blog.id),
    items: [{ ...item, contentHtml: markdownToFeedHtml(blog.body, item.url) }],
  });
};

/** RSS リーダーにフィードを自動検出させる <head> の link */
export const feedHeadLink = (path: string, title: string) => ({
  rel: "alternate",
  type: "application/rss+xml",
  title,
  href: path,
});
