import type { Meta, StoryObj } from "@storybook/react-vite";
import * as styles from "../../../styles/site-header.stories.css";
import { useEffect } from "react";
import { userEvent, within } from "storybook/test";
import { SITE_MENU_SCRIPT } from "../../../lib/site-menu";
import { THEME_SCRIPT, THEME_SYNC_EVENT } from "../../../lib/theme";
import { SiteHeader } from "./site-header";
import { SiteLogo } from "./site-logo";

// NOTE: アプリでは <head> に入れるスクリプト (テーマ・モバイル版のメニュー) を、Storybook では一度だけ実行する
let headScriptsLoaded = false;

/** <head> のスクリプトを動かし、描画したトグルの状態を表示中のテーマに合わせる */
const HeadScripts = () => {
  useEffect(() => {
    if (!headScriptsLoaded) {
      headScriptsLoaded = true;
      new Function(THEME_SCRIPT)();
      new Function(SITE_MENU_SCRIPT)();
    }
    document.dispatchEvent(new Event(THEME_SYNC_EVENT));
  });
  return null;
};

/**
 * 公開サイトの全ページ共通のヘッダーメニュー
 *
 * 画面の上部に固定し、スクロールしても位置が変わらない (プロフィール風の背景の下をスクロールして確認する)。
 * 幅は Home のセクションの中身と同じ。
 * 狭い画面 (37.5rem 以下) ではヘッダーを表示せず、右上のハンバーガーアイコンから開くメニューに切り替える
 * (「×」・背景・リンクを押すか Esc で閉じる)。
 * 右端のトグルで Light / Dark を切り替えられる (ON = Dark)。切り替えた値は localStorage に保存する
 * (アプリと同じく <head> のスクリプト (THEME_SCRIPT) で動かす。保存した値を消すときは localStorage の theme を削除する)。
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
        <HeadScripts />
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

/** モバイル版のメニューを開く */
const openMenu: Story["play"] = async ({ canvasElement }) => {
  await userEvent.click(within(canvasElement).getByRole("button", { name: "メニュー" }));
};

export const Wide: Story = {
  name: "広い画面",
};

export const Narrow: Story = {
  name: "狭い画面 (メニューを閉じた状態)",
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
  name: "狭い画面 (メニューを閉じた状態・ダーク)",
  globals: { theme: "dark", viewport: { value: "mobile1", isRotated: false } },
};

export const MenuOpen: Story = {
  name: "狭い画面 (メニューを開いた状態)",
  globals: { theme: "light", viewport: { value: "mobile1", isRotated: false } },
  play: openMenu,
};

export const MenuOpenDark: Story = {
  name: "狭い画面 (メニューを開いた状態・ダーク)",
  globals: { theme: "dark", viewport: { value: "mobile1", isRotated: false } },
  play: openMenu,
};

/** メインアイコン単体 */
export const Logo: Story = {
  name: "メインアイコン",
  decorators: [],
  parameters: { layout: "centered", docs: { story: { inline: true } } },
  render: () => <SiteLogo className={styles.logo} />,
};
