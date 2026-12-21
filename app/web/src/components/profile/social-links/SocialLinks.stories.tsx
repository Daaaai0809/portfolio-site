import type { Meta, StoryObj } from "@storybook/react-vite";
import { PROFILE } from "../../../lib/profile";
import { SocialIconButton, SocialLinks } from "./social-links";

/**
 * SNS のアイコンボタン (Home のプロフィールセクションで使う)
 *
 * X / GitHub / Zenn の 3 つ。新しいタブで開き、サービス名は aria-label で伝える。hover と Tab キーでのフォーカスを確認する
 */
const meta = {
  title: "Profile/SocialLinks",
  component: SocialLinks,
  args: { links: PROFILE.links },
} satisfies Meta<typeof SocialLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Single: Story = {
  name: "ボタン 1 つ",
  render: () => <SocialIconButton service="github" href={PROFILE.links.github} />,
};
