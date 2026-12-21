import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { ProductDetail } from "../../src/components/product/product-detail/product-detail";
import * as styles from "../../src/styles/product-detail.css";
import type { Props } from "./[id].server";

/**
 * Product の詳細 (/products/:id)
 *
 * 存在しない・下書きは 404 (loader)。読み込めなかったときはメッセージを出す
 */
export default function ProductPage({ product, linkCards }: Props) {
  return (
    <main className={styles.page}>
      <a className={styles.back} href="/products">
        ← Product 一覧
      </a>
      {product === null ? (
        <p className={styles.message} role="alert">
          Product を読み込めませんでした。時間をおいて再読み込みしてください。
        </p>
      ) : (
        <ProductDetail product={product} linkCards={linkCards} />
      )}
    </main>
  );
}
