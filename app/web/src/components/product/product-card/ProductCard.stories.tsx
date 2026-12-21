import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import * as styles from "../../../styles/product-list.css";
import { ProductCard, type ProductCardItem } from "./product-card";

// NOTE: Storybook では CDN がないため、サムネイル・アイコンに似せた SVG を使う
const thumbnail = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="${color}"/><text x="640" y="380" fill="#fff" font-family="sans-serif" font-size="72" text-anchor="middle">${label}</text></svg>`,
  )}`;
const icon = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="${color}"/><text x="12" y="17" fill="#fff" font-family="sans-serif" font-size="13" text-anchor="middle">${label}</text></svg>`,
  )}`;

const technologies = [
  { name: "React", iconUrl: icon("R", "#149eca") },
  { name: "TypeScript", iconUrl: icon("T", "#3178c6") },
  { name: "Cloudflare Workers", iconUrl: icon("C", "#f38020") },
  { name: "Go", iconUrl: icon("G", "#00add8") },
  { name: "Rust", iconUrl: icon("R", "#ce422b") },
  { name: "Docker", iconUrl: icon("D", "#1d63ed") },
  { name: "Terraform", iconUrl: icon("T", "#7b42bc") },
  { name: "PostgreSQL", iconUrl: icon("P", "#336791") },
].map((technology, i) => ({ id: `0193b2c4-1111-7000-8000-00000000000${i}`, ...technology }));

const products: ProductCardItem[] = [
  {
    title: "ポートフォリオサイト",
    thumbnailUrl: thumbnail("Portfolio", "#6f1e9b"),
    technologies: technologies.slice(0, 3),
  },
  {
    title: "サムネイルのない Product (プレースホルダを表示する)",
    thumbnailUrl: null,
    technologies: technologies.slice(3, 4),
  },
  {
    title: "使用技術が多い Product (7 件目から +N で示す)",
    thumbnailUrl: thumbnail("Many", "#210033"),
    technologies,
  },
  {
    title:
      "とても長いタイトルの Product は折り返して表示する。Cloudflare Workers・D1・R2 を使った構成のポートフォリオ",
    thumbnailUrl: thumbnail("Long", "#8a31bd"),
    technologies: [],
  },
].map((item, i) => ({ id: `0193b2c4-0000-7000-8000-00000000000${i + 1}`, ...item }));

/**
 * Product の一覧 (/products) のカード
 *
 * サムネイル (未設定はプレースホルダ)・タイトル・使用技術のアイコンを表示する。カード全体が詳細 (/products/:id) へのリンク
 */
const meta = {
  title: "Product/ProductCard",
  component: ProductCard,
  args: { product: products[0] as ProductCardItem },
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * カードを 1 枚で表示するときの幅
 * NOTE: meta の decorators は story の decorators の外側を包むため、一覧 (Grid) の幅を狭めないよう story ごとに付ける
 */
const singleCard: Decorator = (Story) => <div style={{ maxWidth: "22rem" }}>{Story()}</div>;

export const Default: Story = {
  decorators: [singleCard],
};

export const WithoutThumbnail: Story = {
  name: "サムネイルなし",
  decorators: [singleCard],
  args: { product: products[1] as ProductCardItem },
};

export const ManyTechnologies: Story = {
  name: "使用技術が多い",
  decorators: [singleCard],
  args: { product: products[2] as ProductCardItem },
};

/** 一覧のグリッドに並べたとき (一覧のページ (product-list.css の page) の中身と同じ 61rem の幅) */
export const Grid: Story = {
  name: "一覧",
  decorators: [(Story) => <div style={{ maxWidth: "61rem" }}>{Story()}</div>],
  render: () => (
    <ul className={styles.grid}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  ),
};
