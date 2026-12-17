import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../../.storybook/render";
import { PROFILE } from "../../lib/profile";
import { SocialIconButton, SocialLinks } from "./social-links";

/**
 * SNS のアイコンボタン (app/components/social-links の SocialLinks / SocialIconButton)
 *
 * X / GitHub / Zenn の 3 つ。新しいタブで開き、サービス名は aria-label で伝える。hover と Tab キーでのフォーカスを確認する
 */
const meta = {
  title: "Components/SocialLinks",
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => renderJsx(<SocialLinks links={PROFILE.links} />),
};

export const Single: Story = {
  name: "ボタン 1 つ",
  render: () => renderJsx(<SocialIconButton service="github" href={PROFILE.links.github} />),
};
