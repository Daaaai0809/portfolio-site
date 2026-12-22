import type { Meta, StoryObj } from "@storybook/react-vite";
import * as styles from "../../../styles/product-detail.css";
import { ProductThumbnails } from "./product-thumbnails";

// NOTE: Storybook では CDN がないため、サムネイルに似せた SVG を使う
const image = (label: string, color: string, width = 1280, height = 720) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${color}"/><text x="${width / 2}" y="${height / 2 + 24}" fill="#fff" font-family="sans-serif" font-size="96" text-anchor="middle">${label}</text></svg>`,
  )}`;

const urls = [
  image("1", "#6f1e9b"),
  image("2", "#210033"),
  image("3 (1:1)", "#8a31bd", 800, 800),
  image("4", "#3178c6"),
  image("5", "#f38020"),
];

/**
 * Product の詳細のサムネイル
 *
 * - 2 枚以上はカルーセルで 1 枚ずつ表示し、Home と同じ 5 秒ごとに切り替わる (マウスを乗せている間は止まる)
 * - 1 枚は本文の幅いっぱいに表示する。0 枚は何も表示しない
 * - 16:9 でない画像は中央を切り抜く
 */
const meta = {
  title: "Product/ProductThumbnails",
  component: ProductThumbnails,
  args: { title: "ポートフォリオサイト", urls },
  decorators: [(Story) => <main className={styles.page}>{Story()}</main>],
} satisfies Meta<typeof ProductThumbnails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Five: Story = { name: "5 枚" };

export const Two: Story = { name: "2 枚", args: { urls: urls.slice(0, 2) } };

export const One: Story = { name: "1 枚", args: { urls: urls.slice(0, 1) } };

export const None: Story = { name: "0 枚 (何も表示しない)", args: { urls: [] } };
