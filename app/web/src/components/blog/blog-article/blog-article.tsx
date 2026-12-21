import type { TocItem } from "@portfolio/markdown";
import { Markdown } from "@portfolio/markdown/component";
import type { LinkCards } from "@portfolio/schema";
import * as styles from "../../../styles/blog.css";
import { BlogMeta } from "../shared/blog-meta";
import { BlogTags } from "../shared/blog-tags";
import { BlogToc } from "../blog-toc/blog-toc";
import type { BlogTagItem } from "../shared/types";

export type BlogArticleProps = {
  title: string;
  publishedAt: string | null;
  updatedAt: string;
  views: number;
  tags: readonly BlogTagItem[];
  /** 本文 (Markdown) */
  body: string;
  /** 本文の「URL だけの行」のリンクカードの OGP */
  linkCards?: LinkCards;
  /** 本文の目次 (h1〜h3 を階層にしたもの)。空なら出さない */
  toc?: readonly TocItem[];
};

/** ブログの記事 (タイトル・投稿日・編集日・閲覧数・タグ・目次・本文) */
export const BlogArticle = ({
  title,
  publishedAt,
  updatedAt,
  views,
  tags,
  body,
  linkCards,
  toc = [],
}: BlogArticleProps) => (
  <article className={styles.article}>
    <header className={styles.articleHeader}>
      <h1 className={styles.articleTitle}>{title}</h1>
      <BlogMeta publishedAt={publishedAt} updatedAt={updatedAt} views={views} />
      <BlogTags tags={tags} label="タグ" />
    </header>
    {toc.length > 0 ? (
      <aside className={styles.tocArea}>
        <BlogToc items={toc} />
      </aside>
    ) : null}
    <Markdown source={body} linkCards={linkCards} className={styles.articleBody} />
  </article>
);
