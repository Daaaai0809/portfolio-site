import * as styles from "../../../styles/blog.css";
import { blogPath } from "../shared/blog-path";
import { formatDate } from "../shared/format";

/** 記事のページの横に並べるほかの記事 (シリアライズできる値だけにする。日時は ISO 8601) */
export type BlogSideListItem = {
  id: string;
  title: string;
  publishedAt: string | null;
};

export type BlogSideListProps = {
  /** 投稿日の新しい順に並べたほかの記事 */
  items: readonly BlogSideListItem[];
  className?: string;
};

/**
 * ほかのブログ記事の一覧 (タイトルと投稿日。投稿日の新しい順。タイトルは 2 行までで、それ以降は … で省略する)
 *
 * 記事のページの左に置く。リンクだけで動くため island にしない。記事がなければ何も出さない
 */
export const BlogSideList = ({ items, className }: BlogSideListProps) =>
  items.length === 0 ? null : (
    <nav
      className={className ? `${styles.sideList} ${className}` : styles.sideList}
      aria-labelledby="blog-side-list-heading"
    >
      <p id="blog-side-list-heading" className={styles.tocHeading}>
        ほかの記事
      </p>
      <ol className={styles.sideListItems}>
        {items.map((item) => (
          <li key={item.id}>
            <a className={styles.sideListLink} href={blogPath(item.id)}>
              <span className={styles.sideListTitle} title={item.title}>
                {item.title}
              </span>
              {item.publishedAt ? (
                <time className={styles.sideListDate} dateTime={item.publishedAt}>
                  {formatDate(item.publishedAt)}
                </time>
              ) : null}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
