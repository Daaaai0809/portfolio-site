import type { Meta, StoryObj } from "@storybook/react-vite";
import { BlogSideList, type BlogSideListItem } from "./blog-side-list";

const items: BlogSideListItem[] = Array.from({ length: 30 }, (_, i) => ({
  id: `0193b2c4-0000-7000-8000-${String(i + 1).padStart(12, "0")}`,
  title:
    i === 2
      ? "とても長いタイトルの記事は折り返して表示する。Cloudflare Workers・D1・R2 を使った構成について"
      : `サンプル記事 ${30 - i}`,
  publishedAt: new Date(Date.UTC(2026, 11, 20 - i)).toISOString(),
}));

/**
 * ブログの記事のページの左に置く、ほかの記事の一覧
 *
 * - 投稿日の新しい順に、タイトルと投稿日を並べる (検索・絞り込みはしない)
 * - 記事のページでは画面の高さに収め、一覧の中だけでスクロールする (この story では高さ 24rem に収めている)
 */
const meta = {
  title: "Blog/BlogSideList",
  component: BlogSideList,
  args: { items },
  decorators: [
    (Story) => (
      <div style={{ width: "16rem", height: "24rem", display: "grid" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BlogSideList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
