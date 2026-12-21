import "@portfolio/ui/styles";
import { Link, useRouter } from "@void/react";
import { ProductList } from "../../src/components/product/product-list/product-list";
import * as styles from "../../src/styles/contents.css";
import type { Props } from "./index.server";

/** Product の一覧 (検索・絞り込み・並び順・ページ送り・削除) */
export default function ProductsPage({ products, technologies, query }: Props) {
  const router = useRouter();
  if (!products.ok || !technologies.ok) {
    const error = !products.ok ? products.error : !technologies.ok ? technologies.error : undefined;
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Product</h1>
        <p className={styles.error} role="alert">
          Product を取得できませんでした ({error?.message})。時間をおいて再読み込みしてください。
        </p>
      </div>
    );
  }
  return (
    <ProductList
      page={products.data}
      state={query}
      technologies={technologies.data}
      navigate={(href) => void router.visit(href)}
      refresh={() => void router.refresh()}
      linkComponent={Link}
    />
  );
}
