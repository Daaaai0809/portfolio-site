import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { BlogArticle } from "../../src/components/blog/blog-article/blog-article";
import { BLOG_LIST_PATH } from "../../src/components/blog/shared/blog-path";
import * as styles from "../../src/styles/blog.css";
import type { Props } from "./[id].server";

/** ブログの記事 */
export default function BlogDetail({ blog, linkCards, toc }: Props) {
  return (
    <main className={styles.articlePage}>
      <a className={styles.backLink} href={BLOG_LIST_PATH}>
        ← ブログの一覧へ
      </a>
      <BlogArticle {...blog} linkCards={linkCards} toc={toc} />
    </main>
  );
}
