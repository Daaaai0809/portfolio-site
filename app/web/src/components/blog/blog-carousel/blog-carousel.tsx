import { Carousel, ImageCard } from "@portfolio/ui/components";

/** カルーセルに並べるブログ記事 (island の props にするため、シリアライズできる値だけにする) */
export type BlogCarouselItem = {
  id: string;
  title: string;
  /** OGP 画像のパス (`/blog/:id/og.png?v=<編集日>`) */
  image: string;
};

export type BlogCarouselProps = {
  items: readonly BlogCarouselItem[];
  className?: string;
};

/** 記事のページのパス (記事のページは #30) */
export const blogPath = (id: string): string => `/blog/${encodeURIComponent(id)}`;

/**
 * ブログ記事のカルーセル
 *
 * 1 記事ずつ OGP 画像のカードで表示し、クリックでその記事へ移る (画像内の下部にタイトルを 1 行で表示する)
 */
export const BlogCarousel = ({ items, className }: BlogCarouselProps) => (
  <Carousel
    label="最新のブログ"
    className={className}
    items={items.map((item) => (
      <ImageCard key={item.id} href={blogPath(item.id)} title={item.title} image={item.image} />
    ))}
  />
);

export default BlogCarousel;
