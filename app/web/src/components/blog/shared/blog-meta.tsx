import * as styles from "../../../styles/blog.css";
import { formatDate, formatViews } from "./format";

export type BlogMetaProps = {
  publishedAt: string | null;
  /** 渡したときだけ編集日を出す */
  updatedAt?: string;
  views: number;
};

/** 投稿日・編集日・閲覧数 */
export const BlogMeta = ({ publishedAt, updatedAt, views }: BlogMetaProps) => (
  <dl className={styles.meta}>
    {publishedAt ? (
      <div className={styles.metaItem}>
        <dt className={styles.metaTerm}>投稿日</dt>
        <dd className={styles.metaValue}>
          <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
        </dd>
      </div>
    ) : null}
    {updatedAt ? (
      <div className={styles.metaItem}>
        <dt className={styles.metaTerm}>編集日</dt>
        <dd className={styles.metaValue}>
          <time dateTime={updatedAt}>{formatDate(updatedAt)}</time>
        </dd>
      </div>
    ) : null}
    <div className={styles.metaItem}>
      <dt className={styles.metaTerm}>閲覧数</dt>
      <dd className={styles.metaValue}>{formatViews(views)}</dd>
    </div>
  </dl>
);
