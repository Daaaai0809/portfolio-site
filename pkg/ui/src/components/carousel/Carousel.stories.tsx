import type { Meta, StoryObj } from "@storybook/react-vite";
import { ImageCard } from "../card";
import { Carousel } from "./carousel";
import * as s from "./carousel.stories.css";

type Args = {
  count: number;
  interval: number;
  size: "sm" | "md" | "lg";
};

const image = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="${color}"/><text x="640" y="340" fill="#fff" font-family="sans-serif" font-size="72" text-anchor="middle">${label}</text></svg>`,
  )}`;

const posts = [
  { title: "Void と vanilla-extract でポートフォリオを作る", image: image("1", "#6f1e9b") },
  { title: "デザイントークンをベースカラー 1 色から作る", image: image("2", "#210033") },
  { title: "画像のない記事 (プレースホルダを表示する)" },
  {
    title:
      "とても長いタイトルの記事は 1 行に収まらない分を省略して表示する。Cloudflare Workers・D1・R2 を使った構成について",
    image: image("4", "#8a31bd"),
  },
  { title: "明るい画像でもタイトルが読める", image: image("5", "#f4e9fb") },
];

const items = (count: number) =>
  posts
    .slice(0, count)
    .map((post) => <ImageCard key={post.title} href="#" title={post.title} image={post.image} />);

/**
 * カルーセル (@portfolio/ui/components の Carousel)
 *
 * - 中央に 1 件を表示し、左右に前後の要素の端を見せる。矢印・下部のドットで移り、最後の次は最初へ戻る
 * - 5 秒ごとに自動で次へ移る。マウスを乗せている間・Tab キーでフォーカスしている間・画面外にある間は止まり、操作するとそこから数え直す
 * - OS の「視差効果を減らす」(prefers-reduced-motion) が有効なときは自動で送らず、アニメーションもしない
 * - size で中央の要素の最大幅を指定する (sm 32rem / md 40rem (既定) / lg 48rem)。全体は親の幅いっぱい (中央の要素の 2.5 倍まで) に広がり、
 * 残りの左右に前後の要素を見せる。左右の端は親の幅に合わせて透明にする
 * - 1 件のときは矢印・ドットを出さない。0 件のときは何も描画しない。ここでは並べる要素に ImageCard を使っている
 */
const meta = {
  title: "Components/Carousel",
  args: { count: 5, interval: 5000, size: "md" },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    count: { control: { type: "range", min: 0, max: 5, step: 1 } },
    interval: { control: { type: "number", min: 0, step: 1000 } },
  },
  render: ({ count, interval, size }) => (
    <Carousel label="最新のブログ" items={items(count)} interval={interval} size={size} />
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Five: Story = {
  name: "5 件",
};

export const FiveLight: Story = {
  name: "5 件 (ライト)",
  globals: { theme: "light" },
};

export const FiveDark: Story = {
  name: "5 件 (ダーク)",
  globals: { theme: "dark" },
};

const Counts = () => (
  <div className={s.stack}>
    {[2, 3, 4].map((count) => (
      <div key={count}>
        <p className={s.caption}>{count} 件</p>
        <Carousel label={`${count} 件のカルーセル`} items={items(count)} interval={0} />
      </div>
    ))}
  </div>
);

export const CountsLight: Story = {
  name: "2〜4 件 (ライト)",
  globals: { theme: "light" },
  render: () => <Counts />,
};

export const CountsDark: Story = {
  name: "2〜4 件 (ダーク)",
  globals: { theme: "dark" },
  render: () => <Counts />,
};

export const SingleLight: Story = {
  name: "1 件 (ライト)",
  args: { count: 1 },
  globals: { theme: "light" },
};

export const SingleDark: Story = {
  name: "1 件 (ダーク)",
  args: { count: 1 },
  globals: { theme: "dark" },
};

export const Sizes: Story = {
  name: "サイズ (sm / md / lg)",
  render: () => (
    <div className={s.stack}>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size}>
          <p className={s.caption}>size="{size}"</p>
          <Carousel label={`size ${size} のカルーセル`} items={items(5)} interval={0} size={size} />
        </div>
      ))}
    </div>
  ),
};

const WIDTHS = ["64rem", "48rem", "24rem"] as const;

export const ParentWidths: Story = {
  name: "親の幅に合わせる",
  render: () => (
    <div className={s.stack}>
      {WIDTHS.map((width) => (
        <div key={width} className={s.frame} style={{ maxWidth: width }}>
          <p className={s.caption}>親の幅 {width} (size="md")</p>
          <Carousel label={`親の幅 ${width} のカルーセル`} items={items(5)} interval={0} />
        </div>
      ))}
    </div>
  ),
};
