import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { Link, useRouter } from "@void/react";
import { BlogEditor } from "../../src/components/blog/blog-editor/blog-editor";
import { BLOGS_PATH, editHref } from "../../src/components/blog/shared/list-query";
import * as styles from "../../src/styles/contents.css";
import type { Props } from "./[id].server";

/** ブログの編集。保存してもこのページに留まる */
export default function EditBlogPage({ blog, tags }: Props) {
  const router = useRouter();
  if (!blog.ok || !tags.ok) {
    const error = !blog.ok ? blog.error : !tags.ok ? tags.error : undefined;
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>ブログを編集</h1>
        <p className={styles.error} role="alert">
          {error?.code === "NOT_FOUND"
            ? "ブログが見つかりません。削除された可能性があります。"
            : `ブログを取得できませんでした (${error?.message})。時間をおいて再読み込みしてください。`}
        </p>
        <Link href={BLOGS_PATH}>一覧に戻る</Link>
      </div>
    );
  }
  return (
    <BlogEditor
      // NOTE: 別のブログの編集ページに移ったときに入力を作り直す
      key={blog.data.id}
      blog={blog.data}
      tags={tags.data}
      onCreated={(created) => void router.visit(editHref(created.id))}
      linkComponent={Link}
    />
  );
}
