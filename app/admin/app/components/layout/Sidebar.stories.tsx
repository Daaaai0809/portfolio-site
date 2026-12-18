import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../render";
import * as styles from "../../styles/layout.css";
import { Sidebar } from "./sidebar";

/**
 * admin の全ページ共通のサイドバー (_renderer で表示する)
 *
 * - 管理項目のリンク。表示中のページの項目を強調する (aria-current="page")
 * - まだ無い管理項目は「準備中」として表示する (各 Epic でリンクにする)
 * - 下部にログイン中の GitHub アカウントとログアウト (Access のセッションを破棄する)
 * - 画面の幅が狭いときはページの上に並ぶ
 */
const meta = {
  title: "Layout/Sidebar",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Page = ({ path }: { path: string }) => (
  <div class={styles.layout}>
    <Sidebar currentPath={path} login="Daaaai0809" />
    <main class={styles.main}>
      <p>ページの内容</p>
    </main>
  </div>
);

/** 経歴のページを表示中 */
export const Careers: Story = {
  render: () => renderJsx(<Page path="/careers" />),
};

/** ホームを表示中 */
export const Home: Story = {
  render: () => renderJsx(<Page path="/" />),
};
