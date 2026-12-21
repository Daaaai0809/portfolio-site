import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { Link, useRouter } from "@void/react";
import { ProductEditor } from "../../src/components/product/product-editor/product-editor";
import { editHref, PRODUCTS_PATH } from "../../src/components/product/shared/list-query";
import * as styles from "../../src/styles/contents.css";
import type { Props } from "./[id].server";

/** Product の編集。保存してもこのページに留まる */
export default function EditProductPage({ product, technologies }: Props) {
  const router = useRouter();
  if (!product.ok || !technologies.ok) {
    const error = !product.ok ? product.error : !technologies.ok ? technologies.error : undefined;
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Product を編集</h1>
        <p className={styles.error} role="alert">
          {error?.code === "NOT_FOUND"
            ? "Product が見つかりません。削除された可能性があります。"
            : `Product を取得できませんでした (${error?.message})。時間をおいて再読み込みしてください。`}
        </p>
        <Link href={PRODUCTS_PATH}>一覧に戻る</Link>
      </div>
    );
  }
  return (
    <ProductEditor
      // NOTE: 別の Product の編集ページに移ったときに入力を作り直す
      key={product.data.id}
      product={product.data}
      technologies={technologies.data}
      onCreated={(created) => void router.visit(editHref(created.id))}
      linkComponent={Link}
    />
  );
}
