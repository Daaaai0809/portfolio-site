import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { Link, useRouter } from "@void/react";
import { BlogEditor } from "../../src/components/blog/blog-editor/blog-editor";
import { editHref } from "../../src/components/blog/shared/list-query";
import * as styles from "../../src/styles/contents.css";
import type { Props } from "./new.server";

/** ブログの新規作成。保存したら作成したブログの編集ページに移る */
export default function NewBlogPage({ tags }: Props) {
  const router = useRouter();
  if (!tags.ok) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>ブログを書く</h1>
        <p className={styles.error} role="alert">
          タグを取得できませんでした ({tags.error.message})。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return (
    <BlogEditor
      tags={tags.data}
      onCreated={(blog) => void router.visit(editHref(blog.id), { replace: true })}
      linkComponent={Link}
    />
  );
}
