import { Card, CardBody, CardLink, CardMedia, CardTitle } from "@portfolio/ui/components";
import { productPath } from "../../../lib/product-path";
import * as styles from "../../../styles/product-card.css";
import { TechnologyIcons, type TechnologyItem } from "../technology-list/technology-list";

/** 一覧のカードに表示する Product */
export type ProductCardItem = {
  id: string;
  title: string;
  /** サムネイルの配信 URL。未設定は null (プレースホルダを表示する) */
  thumbnailUrl: string | null;
  technologies: readonly TechnologyItem[];
};

export type ProductCardProps = {
  product: ProductCardItem;
  /** タイトルの見出しのレベル (既定: 2) */
  headingLevel?: 2 | 3 | 4;
  className?: string;
};

const ImageIcon = () => (
  <svg
    className={styles.placeholderIcon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.75" />
    <path d="M21 16l-5-5-9 9" />
  </svg>
);

/**
 * Product の一覧のカード (サムネイル・タイトル・使用技術のアイコン)
 *
 * カード全体がその Product の詳細ページへのリンク (リンクの名前はタイトル)
 */
export const ProductCard = ({ product, headingLevel = 2, className }: ProductCardProps) => (
  <Card as="article" className={[styles.card, className].filter(Boolean).join(" ")}>
    {product.thumbnailUrl ? (
      <CardMedia src={product.thumbnailUrl} alt="" />
    ) : (
      <div className={styles.placeholder}>
        <ImageIcon />
      </div>
    )}
    <CardBody className={styles.body}>
      <CardTitle level={headingLevel}>
        <CardLink href={productPath(product.id)}>{product.title}</CardLink>
      </CardTitle>
      <TechnologyIcons technologies={product.technologies} />
    </CardBody>
  </Card>
);
