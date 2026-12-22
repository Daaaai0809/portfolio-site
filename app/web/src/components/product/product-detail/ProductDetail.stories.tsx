import "@portfolio/markdown/styles";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as styles from "../../../styles/product-detail.css";
import { ProductThumbnails } from "../product-thumbnails/product-thumbnails";
import { ProductDetail, type ProductDetailItem } from "./product-detail";

// NOTE: Storybook では CDN がないため、サムネイル・アイコンに似せた SVG を使う
const image = (label: string, color: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${color}"/><circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 3}" fill="none" stroke="#fff" stroke-width="8"/><text x="${width / 2}" y="${height / 2 + 24}" fill="#fff" font-family="sans-serif" font-size="72" text-anchor="middle">${label}</text></svg>`,
  )}`;
const icon = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="${color}"/><text x="12" y="17" fill="#fff" font-family="sans-serif" font-size="13" text-anchor="middle">${label}</text></svg>`,
  )}`;

const summary = `## 概要

Void + React で作ったポートフォリオサイトです。**Cloudflare Workers** 上で動きます。

- 公開サイトと管理画面を分けた monorepo
- D1 / R2 を使う

![OGP の画像](/images/og/blog.png){ラベル付きの画像: 画像の下に中央揃えで表示する}

ラベルのない画像:

![OGP の画像](/images/og/blog.png)

https://example.com/void

\`\`\`ts
const hello = (name: string) => \`Hello, \${name}\`;
\`\`\`
`;

const product: ProductDetailItem = {
  id: "0193b2c4-0000-7000-8000-000000000001",
  title: "ポートフォリオサイト",
  thumbnailUrls: [
    image("1", "#6f1e9b", 1280, 720),
    image("2", "#210033", 1280, 720),
    image("3", "#3178c6", 1280, 720),
  ],
  technologies: [
    { id: "0193b2c4-1111-7000-8000-000000000000", name: "React", iconUrl: icon("R", "#149eca") },
    {
      id: "0193b2c4-1111-7000-8000-000000000001",
      name: "TypeScript",
      iconUrl: icon("T", "#3178c6"),
    },
    {
      id: "0193b2c4-1111-7000-8000-000000000002",
      name: "Cloudflare Workers",
      iconUrl: icon("C", "#f38020"),
    },
  ],
  publishedAt: "2026-12-01T03:00:00.000Z",
  updatedAt: "2026-12-20T03:00:00.000Z",
  views: 1234,
  summary,
};

/**
 * Product の詳細 (/products/:id) の中身
 *
 * - 上から タイトル → 投稿日・編集日・閲覧数 → サムネイル → 使用技術 → 概要 (Markdown) の順に並べる
 * - サムネイルは 16:9 で表示する (比率が違う画像は中央を切り抜く)。2 枚以上はカルーセル、1 枚は本文の幅いっぱい、未設定なら出さない
 * - 概要の画像・動画は `![説明](URL){ラベル}` と書くと、下にラベルを表示する
 * - 使用技術を押すと、その技術で絞り込んだ一覧 (/products?tech=...) へ移る
 * - story ではページと同じ幅 (最大 48rem) の枠に置く
 */
const meta = {
  title: "Product/ProductDetail",
  component: ProductDetail,
  render: (args) => (
    <ProductDetail
      {...args}
      thumbnails={
        <ProductThumbnails title={args.product.title} urls={args.product.thumbnailUrls} />
      }
    />
  ),
  args: {
    product,
    linkCards: {
      "https://example.com/void": {
        url: "https://example.com/void",
        title: "Void のドキュメント",
        description: "リンクカード (OGP) の表示例",
        siteName: "example.com",
      },
    },
  },
  decorators: [
    (Story) => (
      <main className={styles.page}>
        <a className={styles.back} href="#">
          ← Product 一覧
        </a>
        {Story()}
      </main>
    ),
  ],
} satisfies Meta<typeof ProductDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithThumbnails: Story = { name: "サムネイルが複数 (カルーセル)" };

export const WithThumbnail: Story = {
  name: "サムネイルが 1 枚",
  args: { product: { ...product, thumbnailUrls: [image("16:9", "#6f1e9b", 1280, 720)] } },
};

export const SquareThumbnail: Story = {
  name: "サムネイルが 1 枚 (16:9 でない画像)",
  args: { product: { ...product, thumbnailUrls: [image("1:1", "#210033", 800, 800)] } },
};

export const WithoutThumbnail: Story = {
  name: "サムネイルなし",
  args: { product: { ...product, thumbnailUrls: [] } },
};

export const LongTitle: Story = {
  name: "長いタイトル・使用技術なし",
  args: {
    product: {
      ...product,
      title:
        "とても長いタイトルの Product は折り返して表示する。Cloudflare Workers・D1・R2 を使った構成のポートフォリオサイト",
      technologies: [],
    },
  },
};
