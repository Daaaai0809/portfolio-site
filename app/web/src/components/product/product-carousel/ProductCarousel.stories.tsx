import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProductCarousel, type ProductCarouselItem } from "./product-carousel";

// NOTE: Storybook では CDN がないため、サムネイルに似せた SVG を使う
const thumbnail = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="${color}"/><text x="640" y="380" fill="#fff" font-family="sans-serif" font-size="72" text-anchor="middle">${label}</text></svg>`,
  )}`;

const items: ProductCarouselItem[] = [
  { title: "ポートフォリオサイト", thumbnailUrl: thumbnail("Portfolio", "#6f1e9b") },
  { title: "Discord の通知 Bot", thumbnailUrl: thumbnail("Bot", "#210033") },
  { title: "サムネイルのない Product (プレースホルダを表示する)", thumbnailUrl: null },
  {
    title:
      "とても長いタイトルの Product は 1 行に収まらない分を省略して表示する。Cloudflare Workers・D1・R2 を使った構成",
    thumbnailUrl: thumbnail("Long", "#8a31bd"),
  },
  { title: "CLI ツール", thumbnailUrl: thumbnail("CLI", "#f4e9fb") },
].map((item, i) => ({ id: `0193b2c4-0000-7000-8000-00000000000${i + 1}`, ...item }));

/**
 * Home の Product のカルーセル
 *
 * - 公開中の最新 5 件を、サムネイルのカードで 1 件ずつ表示する (未設定はプレースホルダ)。クリックで Product (/products/:id) へ移る
 * - 0 件のときの「まだ Product がありません」は Home のページ側で表示する
 */
const meta = {
  title: "Product/ProductCarousel",
  component: ProductCarousel,
  args: { items },
} satisfies Meta<typeof ProductCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Five: Story = { name: "5 件" };

export const One: Story = { name: "1 件", args: { items: items.slice(0, 1) } };
