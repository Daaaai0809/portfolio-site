import * as styles from "../../../styles/blog.css";
import { BlogMeta } from "../shared/blog-meta";
import { BlogTags } from "../shared/blog-tags";
import { blogPath } from "../shared/blog-path";
import type { BlogListItem } from "../shared/types";

export type BlogListProps = {
  items: readonly BlogListItem[];
  /** 記事のタイトルの見出しのレベル (既定: 2) */
  headingLevel?: 2 | 3;
};

/** ブログの記事の一覧 (タイトル・投稿日・閲覧数・タグを 1 件ずつ縦に並べる) */
export const BlogList = ({ items, headingLevel = 2 }: BlogListProps) => {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ol className={styles.list}>
      {items.map((item) => (
        <li key={item.id} className={styles.item}>
          <Heading className={styles.itemTitle}>
            <a className={styles.itemLink} href={blogPath(item.id)}>
              {item.title}
            </a>
          </Heading>
          <BlogMeta publishedAt={item.publishedAt} views={item.views} />
          <BlogTags tags={item.tags} label={`「${item.title}」のタグ`} />
        </li>
      ))}
    </ol>
  );
};
