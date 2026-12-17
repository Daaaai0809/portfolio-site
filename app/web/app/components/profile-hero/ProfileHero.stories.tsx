import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../../.storybook/render";
import { ProfileHero } from "./profile-hero";

/**
 * Home のプロフィールセクション (app/components/profile-hero の ProfileHero)
 *
 * 1 画面分の高さ (100svh) で表示する。狭い画面 (40rem 以下) では画像を上、文字を下に並べる。
 * ツールバーの Viewport で画面の幅、Theme でライト / ダークを切り替えられる
 */
const meta = {
  title: "Components/ProfileHero",
  parameters: { layout: "fullscreen" },
  render: () => renderJsx(<ProfileHero />),
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Wide: Story = {
  name: "広い画面",
};

export const Narrow: Story = {
  name: "狭い画面",
  globals: { viewport: { value: "mobile2", isRotated: false } },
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
  globals: { theme: "dark", viewport: { value: "mobile2", isRotated: false } },
};
