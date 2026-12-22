import { Pagination } from "@portfolio/ui/components";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as blogStyles from "../../../styles/blog.css";
import { FeedBackRow, FeedLink, GetFeedsLink } from "./feed-link";

/**
 * RSS のフィードへのアイコンリンク
 *
 * - 一覧は「Get Feeds」の文字を付け、ページ送りの下の右端、詳細は「一覧へ」のリンクの行の右端に置く
 * - 名前は aria-label と title (ツールチップ) で伝える
 */
const meta = {
  title: "Layout/FeedLink",
  component: FeedLink,
  args: { href: "#feed", label: "ブログの新着を RSS で購読する" },
} satisfies Meta<typeof FeedLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 一覧のページ送りの下 (ブログの一覧)。アイコンと文字のどちらも押せる */
export const GetFeeds: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "2rem", maxWidth: "61rem" }}>
      <Pagination page={2} perPage={20} total={90} totalPages={5} hrefFor={(page) => `#${page}`} />
      <GetFeedsLink {...args} />
    </div>
  ),
};

/** ブログの記事の上の行 */
export const BlogDetail: Story = {
  args: { label: "この記事を RSS で読む" },
  render: (args) => (
    <div style={{ maxWidth: "48rem" }}>
      <FeedBackRow {...args}>
        <a className={blogStyles.backLink} href="#blog">
          ← ブログの一覧へ
        </a>
      </FeedBackRow>
    </div>
  ),
};
