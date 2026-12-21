import "@portfolio/ui/styles";
import { Pagination } from "@portfolio/ui/components";
import { ProductCard } from "../../src/components/product/product-card/product-card";
import ProductListControls from "../../src/components/product/product-list-controls/product-list-controls" with {
  island: "load",
};
import { productListHref } from "../../src/controller/product/productParams";
import * as styles from "../../src/styles/product-list.css";
import type { Props } from "./index.server";

/**
 * Product の一覧 (/products)
 *
 * 検索条件 (キーワード・使用技術・並び順・表示件数・ページ) は URL クエリで受け取り、サーバーで描画する
 */
export default function ProductsPage({ query, products, technologies }: Props) {
  const filtered = query.keyword !== undefined || query.technologyIds.length > 0;
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Product</h1>
      <ProductListControls
        keyword={query.keyword}
        technologyIds={query.technologyIds}
        perPage={query.perPage}
        sort={query.sort}
        order={query.order}
        technologies={technologies}
        filtered={filtered}
      />
      {products === null ? (
        <p className={styles.message} role="alert">
          Product を読み込めませんでした。時間をおいて再読み込みしてください。
        </p>
      ) : products.total === 0 ? (
        <p className={styles.message}>
          {filtered ? "条件に合う Product はありません" : "まだ Product がありません"}
        </p>
      ) : (
        <>
          {products.items.length === 0 ? (
            // NOTE: 最後のページより後ろのページを開いたとき。ページ送りで戻れるようにする
            <p className={styles.message}>このページには Product がありません</p>
          ) : (
            <ul className={styles.grid}>
              {products.items.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={products.page}
            totalPages={products.totalPages}
            total={products.total}
            perPage={products.perPage}
            hrefFor={(page) => productListHref({ ...query, page })}
          />
        </>
      )}
    </main>
  );
}
