import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { BlogArticle } from "../../src/components/blog/blog-article/blog-article";
import { BlogSideList } from "../../src/components/blog/blog-side-list/blog-side-list";
import { BLOG_LIST_PATH } from "../../src/components/blog/shared/blog-path";
import * as styles from "../../src/styles/blog.css";
import type { Props } from "./[id].server";

/** ブログの記事 */
export default function BlogDetail({ blog, linkCards, toc, others }: Props) {
  return (
    <main className={styles.articlePage}>
      <a className={styles.backLink} href={BLOG_LIST_PATH}>
        ← ブログの一覧へ
      </a>
      <div className={styles.articleLayout}>
        <div className={styles.articleMain}>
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
