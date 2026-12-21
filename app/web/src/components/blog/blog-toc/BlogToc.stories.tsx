import { toTocTree } from "@portfolio/markdown";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BlogToc } from "./blog-toc";

const items = toTocTree([
  { depth: 1, id: "はじめに", text: "はじめに" },
  { depth: 2, id: "背景", text: "背景" },
  { depth: 2, id: "構成", text: "構成" },
  { depth: 3, id: "cloudflare-workers", text: "Cloudflare Workers" },
  { depth: 3, id: "d1-と-r2", text: "D1 と R2" },
  { depth: 1, id: "実装", text: "実装" },
  {
    depth: 2,
    id: "とても長い見出し",
    text: "とても長い見出しは折り返して表示する。目次の幅を超える分は次の行に送る",
  },
  { depth: 1, id: "まとめ", text: "まとめ" },
]);

/**
 * ブログの記事の目次
 *
 * - 本文の h1〜h3 を階層 (入れ子のリスト) で並べ、押すとその見出しへ移る
 * - 記事のページでは、画面が広いと本文の右側に固定 (sticky) で置き、狭いと本文の上に置く
 * - 見出しがない記事では出さない
 */
const meta = {
  title: "Blog/BlogToc",
  component: BlogToc,
  args: { items },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "16rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BlogToc>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
