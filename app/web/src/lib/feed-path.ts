import { BLOG_LIST_PATH, blogPath } from "../components/blog/shared/blog-path";

/** ブログの一覧のフィードのパス */
export const BLOG_FEED_PATH = `${BLOG_LIST_PATH}/feed.xml`;

/** ブログの記事ごとのフィードのパス */
export const blogFeedPath = (id: string): string => `${blogPath(id)}/feed.xml`;
