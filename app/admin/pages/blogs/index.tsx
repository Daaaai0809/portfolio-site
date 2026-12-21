import "@portfolio/ui/styles";
import { Link, useRouter } from "@void/react";
import { BlogList } from "../../src/components/blog/blog-list/blog-list";
import * as styles from "../../src/styles/contents.css";
import type { Props } from "./index.server";

/** ブログの一覧 (検索・絞り込み・並び順・ページ送り・削除) */
export default function BlogsPage({ blogs, tags, query }: Props) {
  const router = useRouter();
  if (!blogs.ok || !tags.ok) {
    const error = !blogs.ok ? blogs.error : !tags.ok ? tags.error : undefined;
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>ブログ</h1>
        <p className={styles.error} role="alert">
          ブログを取得できませんでした ({error?.message})。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return (
    <BlogList
      page={blogs.data}
      state={query}
      tags={tags.data}
      navigate={(href) => void router.visit(href)}
      refresh={() => void router.refresh()}
      linkComponent={Link}
    />
  );
}
