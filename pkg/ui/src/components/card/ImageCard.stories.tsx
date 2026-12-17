import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../render";
import { ImageCard } from "./image-card";
import * as s from "./card.stories.css";

type Args = {
  href: string;
  title: string;
  image: string;
};

const image = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="${color}"/><text x="640" y="340" fill="#fff" font-family="sans-serif" font-size="72" text-anchor="middle">${label}</text></svg>`,
  )}`;

/**
 * 画像カード (@portfolio/ui/components の ImageCard)
 *
 * カード全体がリンク。画像 (16:9) の下部にタイトルを 1 行で表示し、はみ出す分は "..." で省略する。
 * 画像が未設定のときはプレースホルダを表示する。hover と Tab キーでのフォーカスを確認する
 */
const meta = {
  title: "Components/ImageCard",
  args: {
    href: "#",
    title: "HonoX と vanilla-extract でポートフォリオを作る",
    image: image("Blog", "#6f1e9b"),
  },
  render: (args) =>
    renderJsx(
      <div class={s.stack}>
        <ImageCard {...args} image={args.image || undefined} />
      </div>,
    ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

const Variations = (args: Args) => (
  <div class={s.grid}>
    <ImageCard {...args} />
    <ImageCard href="#" title="画像なし (プレースホルダ)" />
    <ImageCard
      href="#"
      title="とても長いタイトルは 1 行に収まらない分を省略して表示する。Cloudflare Workers・D1・R2 を使った構成について"
      image={image("Long title", "#210033")}
    />
    <ImageCard href="#" title="明るい画像でもタイトルが読める" image={image("Light", "#f4e9fb")} />
  </div>
);

export const Light: Story = {
  name: "Variations (ライト)",
  globals: { theme: "light" },
  render: (args) => renderJsx(<Variations {...args} />),
};

export const Dark: Story = {
  name: "Variations (ダーク)",
  globals: { theme: "dark" },
  render: (args) => renderJsx(<Variations {...args} />),
};
