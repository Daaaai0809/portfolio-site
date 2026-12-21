import type { Meta, StoryObj } from "@storybook/react-vite";
import * as styles from "../../../styles/layout.css";
import { Sidebar } from "./sidebar";

/**
 * admin の全ページ共通のサイドバー (pages/layout.tsx で表示する)
 *
 * - 管理項目のリンク。表示中のページの項目を強調する (aria-current="page")。アプリでは Void の Link でページ内を遷移する
 * - まだ無い管理項目は「準備中」として表示する (各 Epic でリンクにする)
 * - 下部にログイン中の GitHub アカウントとログアウト (Access のセッションを破棄する)
 * - 画面の高さに固定し、ページが長くても伸びない。スクロールしても画面内に留まる (中身が画面より高いときはサイドバー内でスクロールする)
 * - 画面の幅が狭いときはページの上に並ぶ
 */
const meta = {
  title: "Layout/Sidebar",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Page = ({ path, paragraphs = 1 }: { path: string; paragraphs?: number }) => (
  <div className={styles.layout}>
    <Sidebar currentPath={path} login="Daaaai0809" />
    <main className={styles.main}>
      {Array.from({ length: paragraphs }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 並びが変わらない表示用のダミー
        <p key={i}>ページの内容 {i + 1}</p>
      ))}
    </main>
  </div>
);

/** 経歴のページを表示中 */
export const Careers: Story = {
  render: () => <Page path="/careers" />,
};

/** ホームを表示中 */
export const Home: Story = {
  render: () => <Page path="/" />,
};

/** ページが画面より長いとき。サイドバーは画面の高さのまま、スクロールしても画面内に留まる */
export const LongPage: Story = {
  render: () => <Page path="/blogs" paragraphs={80} />,
};
