import type { Meta, StoryObj } from "@storybook/react-vite";
import { LinkCard } from "./link-card";
import * as s from "./card.stories.css";

type Args = {
  url: string;
  title: string;
  description: string;
  image: string;
  siteName: string;
  favicon: string;
  newTab: boolean;
};

const ogImage = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#210033"/><text x="600" y="340" fill="#fff" font-family="sans-serif" font-size="64" text-anchor="middle">OGP Image</text></svg>',
)}`;

const favicon = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" rx="6" fill="#8a31bd"/><text x="16" y="22" fill="#fff" font-family="sans-serif" font-size="18" text-anchor="middle">E</text></svg>',
)}`;

/**
 * リンクカード (@portfolio/ui/components の LinkCard)
 *
 * OGP は表示時に取得してキャッシュする方針で、取得処理と Markdown の「URL だけの行」からの変換は別 Issue で実装する。
 * ここでは取得済みの値を props で渡している。カードの幅が狭いとき (30rem 以下) は画像を出さない。
 * favicon を省略するとサイトの /favicon.ico を使い、読み込めないときは地球儀のアイコンを出す
 */
const meta = {
  title: "Components/LinkCard",
  args: {
    url: "https://example.com/articles/honox-vanilla-extract",
    title: "HonoX と vanilla-extract でポートフォリオを作る",
    description:
      "Cloudflare Workers 上で動くポートフォリオサイトの構成と、vanilla-extract によるスタイルの方針について解説します。",
    image: ogImage,
    siteName: "Example Blog",
    favicon,
    newTab: true,
  },
  render: (args) => (
    <div className={s.stack}>
      <LinkCard
        {...args}
        title={args.title || undefined}
        description={args.description || undefined}
        image={args.image || undefined}
        siteName={args.siteName || undefined}
        favicon={args.favicon || undefined}
      />
    </div>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Variations: Story = {
  render: (args) => (
    <div className={s.stack}>
      <p className={s.caption}>すべての OGP あり</p>
      <LinkCard {...args} />
      <p className={s.caption}>画像なし</p>
      <LinkCard {...args} image={undefined} />
      <p className={s.caption}>説明なし・サイト名なし (ホスト名を表示)</p>
      <LinkCard url={args.url} title={args.title} image={args.image} favicon={args.favicon} />
      <p className={s.caption}>favicon を省略 (サイトの /favicon.ico を使う)</p>
      <LinkCard
        url="https://github.com/honojs/hono"
        title="honojs/hono: Web framework built on Web Standards"
        description="Web framework built on Web Standards"
        siteName="GitHub"
      />
      <p className={s.caption}>favicon を読み込めない (地球儀のアイコン。ブラウザ上で切り替える)</p>
      <LinkCard
        url="https://example.com/"
        title={args.title}
        description={args.description}
        favicon="https://example.com/missing-favicon.ico"
      />
      <p className={s.caption}>
        favicon なし (null。サーバーで確認済み。JS なしでも地球儀のアイコン)
      </p>
      <LinkCard url={args.url} title={args.title} description={args.description} favicon={null} />
      <p className={s.caption}>OGP を取得できなかった (URL だけ)</p>
      <LinkCard url="https://example.com/very/long/path/that/has/no/ogp/information/at/all?query=string" />
      <p className={s.caption}>幅が狭い (画像を出さない)</p>
      <div className={s.narrow}>
        <LinkCard {...args} />
      </div>
    </div>
  ),
};
