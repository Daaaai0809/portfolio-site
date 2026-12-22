import type { Meta, StoryObj } from "@storybook/react-vite";
import type { BlogListItem } from "../shared/types";
import { BlogList } from "./blog-list";

const tag = (id: number, name: string) => ({
  id: `0193b2c4-0000-7000-9000-${String(id).padStart(12, "0")}`,
  name,
});

const item = (
  i: number,
  title: string,
  tags: BlogListItem["tags"],
  views: number,
): BlogListItem => ({
  id: `0193b2c4-0000-7000-8000-${String(i).padStart(12, "0")}`,
  title,
  publishedAt: new Date(Date.UTC(2026, 11, 21 - i)).toISOString(),
  updatedAt: new Date(Date.UTC(2026, 11, 21 - i)).toISOString(),
  views,
  tags,
});

const items: BlogListItem[] = [
  item(
    1,
    "Cloudflare Workers で個人サイトを作った",
    [tag(1, "Cloudflare"), tag(2, "Workers")],
    1234,
  ),
  item(
    2,
    "とても長いタイトルの記事は折り返して表示する。Cloudflare Workers・D1・R2 を使った構成について",
    [
      tag(1, "Cloudflare"),
      tag(3, "D1"),
      tag(4, "R2"),
      tag(5, "Drizzle"),
      tag(6, "vanilla-extract"),
      tag(7, "TypeScript"),
      tag(8, "Clean Architecture"),
    ],
    56,
  ),
  item(3, "タグのない記事", [], 0),
];

/**
 * ブログの記事の一覧 (Blog ページ)
 *
 * - 1 件ずつ横長のカードにし、タイトルの下にタグ (左) と投稿日・閲覧数 (右端) を並べる
 * - タグが多い・幅が狭いと、投稿日・閲覧数は次の行の右端に折り返す
 * - タグがない記事でも、投稿日・閲覧数は右端に置く
 */
const meta = {
  title: "Blog/BlogList",
  component: BlogList,
  args: { items },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "64rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BlogList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** スマートフォンの幅 */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "22rem" }}>
        <Story />
      </div>
    ),
  ],
};
