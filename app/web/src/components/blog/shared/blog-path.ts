/** ブログの一覧のパス */
export const BLOG_LIST_PATH = "/blog";

/**
 * 記事のページのパス
 * NOTE: island (カルーセル) からも使うため、ほかのモジュール (スキーマなど) を import しない
 */
export const blogPath = (id: string): string => `${BLOG_LIST_PATH}/${encodeURIComponent(id)}`;
