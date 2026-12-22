import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { BlogArticle } from "../../src/components/blog/blog-article/blog-article";
import { BlogSideList } from "../../src/components/blog/blog-side-list/blog-side-list";
import { BLOG_LIST_PATH } from "../../src/components/blog/shared/blog-path";
import { FeedBackRow } from "../../src/components/layout/feed-link/feed-link";
import { blogFeedPath } from "../../src/lib/feed-path";
import * as styles from "../../src/styles/blog.css";
import type { Props } from "./[id].server";

/** ブログの記事 */
export default function BlogDetail({ blog, linkCards, toc, others }: Props) {
  return (
    <main className={styles.articlePage}>
      {/* NOTE: 一覧へのリンクは記事の列に置き、ほかの記事の一覧をページの上端から始める (一覧の高さを画面に収めるため) */}
      <div className={styles.articleLayout}>
        <div className={styles.articleMain}>
          <FeedBackRow href={blogFeedPath(blog.id)} label="この記事を RSS で読む">
            <a className={styles.backLink} href={BLOG_LIST_PATH}>
              ← ブログの一覧へ
            </a>
          </FeedBackRow>
          <BlogArticle {...blog} linkCards={linkCards} toc={toc} />
        </div>
        {others.length > 0 ? (
          <aside className={styles.sideArea}>
            <BlogSideList items={others} />
          </aside>
        ) : null}
      </div>
    </main>
  );
}
