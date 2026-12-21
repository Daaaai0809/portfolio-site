import type { Meta, StoryObj } from "@storybook/react-vite";
import { BlogCarousel, type BlogCarouselItem } from "./blog-carousel";

// NOTE: Storybook では OGP 画像のルートがないため、OGP 画像に似せた SVG を使う
const image = (title: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#210033"/><text x="80" y="315" fill="#fff" font-family="sans-serif" font-size="56">${title}</text></svg>`,
  )}`;

const titles = [
  "Void と vanilla-extract でポートフォリオを作る",
  "デザイントークンをベースカラー 1 色から作る",
  "Cloudflare Workers で OGP 画像を生成する",
  "とても長いタイトルの記事は 1 行に収まらない分を省略して表示する。Cloudflare Workers・D1・R2 を使った構成について",
  "D1 と R2 でブログの記事と画像を管理する",
];

const items: BlogCarouselItem[] = titles.map((title, i) => ({
  id: `0193b2c4-0000-7000-8000-00000000000${i + 1}`,
  title,
  image: image(title.slice(0, 20)),
}));

/**
 * Home のブログ記事のカルーセル
 *
 * - 公開中の最新 5 件を、記事の OGP 画像のカードで 1 件ずつ表示する。クリックで記事 (/blog/:id) へ移る
 * - 0 件のときの「まだ記事がありません」は Home のページ側で表示する
 */
const meta = {
  title: "Blog/BlogCarousel",
  component: BlogCarousel,
  args: { items },
} satisfies Meta<typeof BlogCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Five: Story = { name: "5 件" };

export const One: Story = { name: "1 件", args: { items: items.slice(0, 1) } };
