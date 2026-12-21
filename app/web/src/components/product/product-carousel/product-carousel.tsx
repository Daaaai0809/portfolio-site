import { Carousel, ImageCard } from "@portfolio/ui/components";

/** カルーセルに並べる Product (island の props にするため、シリアライズできる値だけにする) */
export type ProductCarouselItem = {
  id: string;
  title: string;
  /** サムネイルの配信 URL。未設定は null (プレースホルダを表示する) */
  thumbnailUrl: string | null;
};

export type ProductCarouselProps = {
  items: readonly ProductCarouselItem[];
  className?: string;
};

/** Product のページのパス (Product のページは #36) */
export const productPath = (id: string): string => `/products/${encodeURIComponent(id)}`;

/**
 * Product のカルーセル
 *
 * 1 件ずつサムネイルのカードで表示し、クリックでその Product へ移る (画像内の下部にタイトルを 1 行で表示する)
 */
export const ProductCarousel = ({ items, className }: ProductCarouselProps) => (
  <Carousel
    label="最新の Product"
    className={className}
    items={items.map((item) => (
      <ImageCard
        key={item.id}
        href={productPath(item.id)}
        title={item.title}
        image={item.thumbnailUrl ?? undefined}
      />
    ))}
  />
);

export default ProductCarousel;
