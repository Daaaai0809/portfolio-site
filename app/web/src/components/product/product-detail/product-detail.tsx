import { Markdown } from "@portfolio/markdown/component";
import type { LinkCards } from "@portfolio/schema";
import type { ReactNode } from "react";
import { productListHref } from "../../../controller/product/productParams";
import { formatDate } from "../../../lib/date";
import * as styles from "../../../styles/product-detail.css";
import { TechnologyChips, type TechnologyItem } from "../technology-list/technology-list";

/** 詳細に表示する Product (日時は ISO 8601 の文字列) */
export type ProductDetailItem = {
  id: string;
  title: string;
  /** サムネイルの配信 URL (表示順) */
  thumbnailUrls: readonly string[];
  technologies: readonly TechnologyItem[];
  /** 投稿日 */
  publishedAt: string;
  /** 編集日 */
  updatedAt: string;
  views: number;
  /** 概要 (Markdown) */
  summary: string;
};

export type ProductDetailProps = {
  product: ProductDetailItem;
  /** サムネイルの表示 (ProductThumbnails)。ブラウザ上で動くため、ページで island にしたものを渡す */
  thumbnails?: ReactNode;
  /** 概要の「URL だけの行」の URL ごとの OGP */
  linkCards?: LinkCards;
};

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
 * Product の詳細
 *
 * タイトル・投稿日・編集日・閲覧数・サムネイル (複数ならカルーセル。未設定なら出さない)・使用技術・概要 (Markdown) を表示する。
 * 使用技術を押すと、その技術で絞り込んだ一覧へ移る
 */
export const ProductDetail = ({ product, thumbnails, linkCards }: ProductDetailProps) => (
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
    {thumbnails}
    <TechnologyChips
      technologies={product.technologies}
      hrefFor={(technology) => technologyHref(technology.id)}
    />
    <Markdown source={product.summary} linkCards={linkCards} />
  </article>
);
