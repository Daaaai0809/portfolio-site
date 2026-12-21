import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { Link, useRouter } from "@void/react";
import { ProductEditor } from "../../src/components/product/product-editor/product-editor";
import { editHref } from "../../src/components/product/shared/list-query";
import * as styles from "../../src/styles/contents.css";
import type { Props } from "./new.server";

/** Product の新規作成。保存したら作成した Product の編集ページに移る */
export default function NewProductPage({ technologies }: Props) {
  const router = useRouter();
  if (!technologies.ok) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Product を追加</h1>
        <p className={styles.error} role="alert">
          使用技術を取得できませんでした ({technologies.error.message}
          )。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return (
    <ProductEditor
      technologies={technologies.data}
      onCreated={(product) => void router.visit(editHref(product.id), { replace: true })}
      linkComponent={Link}
    />
  );
}
