import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../render";
import { Card, CardBody, CardLink, CardMedia, CardText, CardTitle } from "./card";
import * as s from "./card.stories.css";

/**
 * カード (@portfolio/ui/components の Card / CardBody / CardMedia / CardTitle / CardText / CardLink)
 *
 * タイトルを CardLink で囲むとカード全体がリンクになる。hover と Tab キーでのフォーカスを確認する。
 * CardText は既定で 2 行を超える分を "..." で省略する (lines で 1 / 2 / 3 / "none" を指定できる)
 */
const meta = {
  title: "Components/Card",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const image = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="${color}"/><text x="320" y="190" fill="#fff" font-family="sans-serif" font-size="32" text-anchor="middle">${label}</text></svg>`,
  )}`;

const posts = [
  {
    title: "HonoX と vanilla-extract でポートフォリオを作る",
    summary:
      "Cloudflare Workers 上で動くポートフォリオサイトの構成と、スタイルの方針について。HonoX の island と vanilla-extract の組み合わせ方、Storybook での確認の流れもあわせて紹介する。",
    date: "2026-12-16",
    image: image("Blog", "#6f1e9b"),
  },
  {
    title: "デザイントークンをベースカラー 1 色から作る",
    summary: "#210033 の明度を調整したスケールと、ダークモードの切り替え。",
    date: "2026-12-10",
    image: image("Design", "#210033"),
  },
  {
    title: "画像のない記事",
    summary: "CardMedia を省くと本文だけのカードになる。",
    date: "2026-12-01",
  },
];

export const LinkedList: Story = {
  name: "Linked (一覧)",
  render: () =>
    renderJsx(
      <ul class={s.grid}>
        {posts.map((post) => (
          <Card as="li">
            {post.image ? <CardMedia src={post.image} alt="" /> : null}
            <CardBody>
              <CardTitle>
                <CardLink href="#">{post.title}</CardLink>
              </CardTitle>
              <CardText>{post.summary}</CardText>
              <p class={s.meta}>
                <time datetime={post.date}>{post.date}</time>
              </p>
            </CardBody>
          </Card>
        ))}
      </ul>,
    ),
};

export const Static: Story = {
  name: "Static (リンクなし)",
  render: () =>
    renderJsx(
      <div class={s.stack}>
        <Card>
          <CardBody>
            <CardTitle>株式会社 Example</CardTitle>
            <CardText>2024-04 〜 現在 / ソフトウェアエンジニア</CardText>
            <CardText lines="none">
              Web アプリケーションの設計・開発を担当。lines="none"
              を指定すると説明文を省略せずに全文を表示する。経歴のように全文を見せたい場合に使う。
            </CardText>
          </CardBody>
        </Card>
        <Card tone="surface">
          <CardBody>
            <CardTitle>tone="surface"</CardTitle>
            <CardText>背景を surface にしたカード</CardText>
          </CardBody>
        </Card>
      </div>,
    ),
};

export const Padding: Story = {
  render: () =>
    renderJsx(
      <div class={s.stack}>
        {(["sm", "md", "lg"] as const).map((padding) => (
          <Card>
            <CardBody padding={padding}>
              <p class={s.caption}>padding="{padding}"</p>
              <CardText>CardBody の余白</CardText>
            </CardBody>
          </Card>
        ))}
      </div>,
    ),
};
