import { Carousel } from "@portfolio/ui/components";
import * as styles from "../../../styles/product-detail.css";

export type ProductThumbnailsProps = {
  /** Product のタイトル (読み上げ用) */
  title: string;
  /** サムネイルの配信 URL (表示順)。island の props にするため、シリアライズできる値だけにする */
  urls: readonly string[];
};

/**
 * Product の詳細のサムネイル
 *
 * - 2 枚以上なら、Home と同じカルーセル (同じ間隔で自動で切り替わる) で 1 枚ずつ表示する
 * - 1 枚なら本文の幅いっぱいにそのまま表示し、0 枚なら何も表示しない
 */
export const ProductThumbnails = ({ title, urls }: ProductThumbnailsProps) => {
  const [first, ...rest] = urls;
  if (first === undefined) return null;
  if (rest.length === 0) return <img className={styles.thumbnail} src={first} alt="" />;
  return (
    <Carousel
      label={`${title} のサムネイル`}
      items={urls.map((url, i) => (
        <img
          key={url}
          className={styles.thumbnail}
          src={url}
          alt={`${title} のサムネイル ${i + 1} 枚目`}
        />
      ))}
    />
  );
};

// NOTE: island (`with { island: "load" }`) として import するときは default export を使う
export default ProductThumbnails;
