import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProfileHero } from "../profile-hero/profile-hero";
import DriftBackground from "./drift-background";

/**
 * プロフィールセクションの背景を走る、線画の車のドリフト
 *
 * 走行パターンを固定して、2〜5 秒の間隔で繰り返す。パターン・向きは Controls で切り替えられる。
 * OS の「視差効果を減らす」(prefers-reduced-motion: reduce) が有効なときは表示しない
 */
const meta = {
  title: "Profile/DriftBackground",
  component: DriftBackground,
  parameters: { layout: "fullscreen" },
  argTypes: {
    pattern: {
      control: "inline-radio",
      options: ["drift", "transition", "spin", "tandem", "tandem-transition"],
    },
    direction: { control: "inline-radio", options: [1, -1] },
  },
  render: (args) => <ProfileHero background={<DriftBackground {...args} />} />,
} satisfies Meta<typeof DriftBackground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Random: Story = {
  name: "抽選 (本番と同じ)",
};

export const Drift: Story = {
  name: "通常のドリフト",
  args: { pattern: "drift" },
};

export const Transition: Story = {
  name: "振っ返し",
  args: { pattern: "transition" },
};

export const Spin: Story = {
  name: "振っ返し → スピン",
  args: { pattern: "spin" },
};

export const Tandem: Story = {
  name: "追走",
  args: { pattern: "tandem" },
};

export const TandemTransition: Story = {
  name: "追走の振っ返し",
  args: { pattern: "tandem-transition" },
};

export const Narrow: Story = {
  name: "狭い画面",
  globals: { viewport: { value: "mobile2", isRotated: false } },
};
