import type { Meta, StoryObj } from "@storybook/react-vite";
import * as styles from "../../../styles/site-header.stories.css";
import { SiteHeader } from "./site-header";
import { SiteLogo } from "./site-logo";

/**
 * 公開サイトの全ページ共通のヘッダーメニュー
 *
 * 画面の上部に固定し、スクロールしても位置が変わらない (プロフィール風の背景の下をスクロールして確認する)。
 * 幅は Home のセクションの中身と同じ。狭い画面 (30rem 以下) ではロゴと文字を小さくする。
 * ツールバーの Viewport で画面の幅、Theme でライト / ダークを切り替えられる
 */
const meta = {
  title: "Layout/SiteHeader",
  component: SiteHeader,
  parameters: {
    layout: "fullscreen",
    // NOTE: ヘッダーは position: fixed のため、Docs では story ごとに iframe で表示する
    docs: { story: { inline: false, iframeHeight: 360 } },
  },
  decorators: [
    (Story) => (
      <>
        <Story />
        <div className={styles.hero} />
        <div className={styles.body}>
          {Array.from({ length: 12 }, (_, i) => `dummy-${i}`).map((key) => (
            <p key={key}>
              ヘッダーの下を文章が通るときの見た目を確認するためのダミーの文章です。背景はぼかして表示します。
            </p>
          ))}
        </div>
      </>
    ),
  ],
} satisfies Meta<typeof SiteHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Wide: Story = {
  name: "広い画面",
};

export const Narrow: Story = {
  name: "狭い画面",
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const Light: Story = {
  name: "ライト",
  globals: { theme: "light" },
};

export const Dark: Story = {
  name: "ダーク",
  globals: { theme: "dark" },
};

export const NarrowDark: Story = {
  name: "狭い画面 (ダーク)",
  globals: { theme: "dark", viewport: { value: "mobile1", isRotated: false } },
};

/** メインアイコン単体 */
export const Logo: Story = {
  name: "メインアイコン",
  decorators: [],
  parameters: { layout: "centered", docs: { story: { inline: true } } },
  render: () => <SiteLogo className={styles.logo} />,
};
