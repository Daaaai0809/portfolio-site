import "@portfolio/ui/styles";
import "@portfolio/markdown/styles";
import { Markdown } from "@portfolio/markdown/component";
import { TechnologyChips } from "../../src/components/product/technology-list/technology-list";
import { productListHref } from "../../src/controller/product/productParams";
import { formatDate } from "../../src/lib/date";
import * as styles from "../../src/styles/product-detail.css";
import type { Props } from "./[id].server";

const viewsFormat = new Intl.NumberFormat("ja-JP");

/** 技術で絞り込んだ一覧の URL (ほかの条件は既定値) */
const technologyHref = (id: string) =>
  productListHref({
    keyword: undefined,
    technologyIds: [id],
    page: 1,
    perPage: 20,
    sort: "publishedAt",
    order: "desc",
  });

/**
 * Product の詳細 (/products/:id)
 *
 * タイトル・投稿日・編集日・閲覧数・サムネイル・使用技術・概要 (Markdown) を表示する。存在しない・下書きは 404 (loader)
 */
export default function ProductPage({ product, linkCards }: Props) {
  if (product === null) {
    return (
      <main className={styles.page}>
        <a className={styles.back} href="/products">
          ← Product 一覧
        </a>
        <p className={styles.message} role="alert">
          Product を読み込めませんでした。時間をおいて再読み込みしてください。
        </p>
      </main>
    );
  }
  return (
    <main className={styles.page}>
      <a className={styles.back} href="/products">
        ← Product 一覧
      </a>
      <article className={styles.header}>
        <h1 className={styles.title}>{product.title}</h1>
        <dl className={styles.meta}>
          <div className={styles.metaItem}>
            <dt className={styles.metaTerm}>投稿日</dt>
            <dd className={styles.metaValue}>
              <time dateTime={product.publishedAt}>{formatDate(product.publishedAt)}</time>
            </dd>
          </div>
          <div className={styles.metaItem}>
            <dt className={styles.metaTerm}>編集日</dt>
            <dd className={styles.metaValue}>
              <time dateTime={product.updatedAt}>{formatDate(product.updatedAt)}</time>
            </dd>
          </div>
          <div className={styles.metaItem}>
            <dt className={styles.metaTerm}>閲覧数</dt>
            <dd className={styles.metaValue}>{viewsFormat.format(product.views)}</dd>
          </div>
        </dl>
        {product.thumbnailUrl ? (
          <img className={styles.thumbnail} src={product.thumbnailUrl} alt="" />
        ) : null}
        <TechnologyChips
          technologies={product.technologies}
          hrefFor={(technology) => technologyHref(technology.id)}
        />
        <Markdown source={product.summary} linkCards={linkCards} />
      </article>
    </main>
  );
}
