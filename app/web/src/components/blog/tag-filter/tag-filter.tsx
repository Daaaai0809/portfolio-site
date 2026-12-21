import * as styles from "../../../styles/blog.css";
import type { BlogTagItem } from "../shared/types";

export type TagFilterItem = BlogTagItem & {
  /** 公開済みの記事の件数 */
  blogCount: number;
};

export type TagFilterProps = {
  tags: readonly TagFilterItem[];
  /** 選択中のタグの ID */
  selected: readonly string[];
  /** タグの選択を切り替えた一覧の URL */
  hrefFor: (tagId: string) => string;
  /** すべてのタグの選択を外した一覧の URL */
  clearHref: string;
};

/**
 * タグでの絞り込み (タグ名と記事の件数のリンク)
 *
 * - クリックで選択を切り替える。複数選ぶと、すべてのタグを持つ記事に絞り込む
 * - 記事が 0 件のタグは出さない (選択中なら外せるように出す)
 * - リンクだけで動くため island にしない
 */
export const TagFilter = ({ tags, selected, hrefFor, clearHref }: TagFilterProps) => {
  const visible = tags.filter((tag) => tag.blogCount > 0 || selected.includes(tag.id));
  if (visible.length === 0) return null;
  return (
    <nav className={styles.tagFilter} aria-labelledby="blog-tag-filter-label">
      <p id="blog-tag-filter-label" className={styles.filterLabel}>
        タグ
      </p>
      <ul className={styles.tagList}>
        <li>
          <a className={styles.tag} href={clearHref} aria-current={selected.length === 0}>
            すべて
          </a>
        </li>
        {visible.map((tag) => {
          const active = selected.includes(tag.id);
          return (
            <li key={tag.id}>
              <a
                className={styles.tag}
                href={hrefFor(tag.id)}
                aria-current={active}
                aria-label={`${tag.name} (${tag.blogCount} 件)${active ? "、選択中" : ""}`}
              >
                {tag.name}
                <span className={styles.tagCount} aria-hidden="true">
                  {tag.blogCount}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
