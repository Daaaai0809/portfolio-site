import * as styles from "../../../styles/blog.css";
import { tagHref } from "./paths";
import type { BlogTagItem } from "./types";

/** 記事に付いたタグ (クリックでそのタグの一覧へ移る) */
export const BlogTags = ({ tags, label }: { tags: readonly BlogTagItem[]; label: string }) =>
  tags.length === 0 ? null : (
    <ul className={styles.tagList} aria-label={label}>
      {tags.map((tag) => (
        <li key={tag.id}>
          <a className={styles.tagSmall} href={tagHref(tag.id)}>
            {tag.name}
          </a>
        </li>
      ))}
    </ul>
  );
