import "@portfolio/ui/styles";
import { Pagination } from "@portfolio/ui/components";
import BlogListForm from "../../src/components/blog/blog-list-form/blog-list-form" with {
  island: "load",
};
import { BlogList } from "../../src/components/blog/blog-list/blog-list";
import { blogListHref } from "../../src/components/blog/shared/paths";
import * as styles from "../../src/styles/blog.css";
import type { Props } from "./index.server";

/** ブログの一覧 (検索・タグの絞り込み・並び替え・ページ送り) */
export default function BlogIndex({ query, blogs, tags }: Props) {
  const filtered = query.keyword !== undefined || query.tagIds.length > 0;
  return (
    <main className={styles.page}>
      <h1 className={styles.pageHeading}>Blog</h1>
      <BlogListForm
        keyword={query.keyword}
        tagIds={query.tagIds}
        sort={query.sort}
        order={query.order}
        perPage={query.perPage}
        tags={tags}
        filtered={filtered}
      />
      {blogs.items.length === 0 ? (
        <p className={styles.message}>
          {filtered ? "条件に合う記事はありません" : "まだ記事がありません"}
        </p>
      ) : (
        <BlogList items={blogs.items} />
      )}
      <Pagination
        page={query.page}
        perPage={query.perPage}
        total={blogs.total}
        totalPages={blogs.totalPages}
        hrefFor={(page) => blogListHref({ ...query, page })}
      />
    </main>
  );
}
