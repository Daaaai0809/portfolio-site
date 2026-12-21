import type { TocItem } from "@portfolio/markdown";
import * as styles from "../../../styles/blog.css";

export type BlogTocProps = {
  /** 階層にした目次 (@portfolio/markdown の toTocTree) */
  items: readonly TocItem[];
  className?: string;
};

const TocList = ({ items, nested }: { items: readonly TocItem[]; nested?: boolean }) => (
  <ol className={nested ? styles.tocNested : styles.tocList}>
    {items.map((item) => (
      <li key={item.id}>
        <a className={styles.tocLink} href={`#${encodeURIComponent(item.id)}`}>
          {item.text}
        </a>
        {item.children.length > 0 ? <TocList items={item.children} nested /> : null}
      </li>
    ))}
  </ol>
);

/**
 * 記事の目次 (本文の h1〜h3 を階層にしたもの)
 *
 * ページ内リンクだけで動くため island にしない。見出しがなければ何も出さない
 */
export const BlogToc = ({ items, className }: BlogTocProps) =>
  items.length === 0 ? null : (
    <nav
      className={className ? `${styles.toc} ${className}` : styles.toc}
      aria-labelledby="blog-toc-heading"
    >
      <p id="blog-toc-heading" className={styles.tocHeading}>
        目次
      </p>
      <TocList items={items} />
    </nav>
  );
