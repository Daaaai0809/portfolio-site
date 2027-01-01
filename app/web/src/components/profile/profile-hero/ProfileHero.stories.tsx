import type { Meta, StoryObj } from "@storybook/react-vite";
import DriftBackground from "../drift-background/drift-background";
import { ProfileHero } from "./profile-hero";

/**
 * Home のプロフィールセクション
 *
 * 1 画面分の高さ (100svh) で表示する。狭い画面 (40rem 以下) では画像を上、文字を下に並べる。
 * ツールバーの Viewport で画面の幅、Theme でライト / ダークを切り替えられる
 */
const meta = {
  title: "Profile/ProfileHero",
  component: ProfileHero,
  parameters: { layout: "fullscreen" },
  args: { background: <DriftBackground /> },
} satisfies Meta<typeof ProfileHero>;

export default meta;
type Story = StoryObj<typeof meta>;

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
