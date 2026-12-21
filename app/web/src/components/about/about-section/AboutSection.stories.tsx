import type { Meta, StoryObj } from "@storybook/react-vite";
import { AboutSection } from "./about-section";

/**
 * Home の About (簡単なプロフィールと自己紹介)
 *
 * - プロフィール (出身・生年月日と年齢・現在の所属) と、左揃えの自己紹介の文章
 * - 年齢は表示した時点の日付 (日本時間) から求める (story は 2026-12-21 に固定)
 * - 所属は admin から編集する。空 (未登録・取得できなかった) なら所属の行を表示しない
 * - ツールバーの Viewport で画面の幅、Theme でライト / ダークを切り替えられる
 */
const meta = {
  title: "About/AboutSection",
  component: AboutSection,
  parameters: { layout: "padded" },
  args: {
    currentOrg: "埼玉大学大学院 理工学研究科 数理電子情報専攻 M2",
    now: new Date("2026-12-21T12:00:00+09:00"),
  },
} satisfies Meta<typeof AboutSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 所属が未登録 (または取得できなかった)。所属の行を表示しない */
export const WithoutOrg: Story = {
  name: "所属なし",
  args: { currentOrg: "" },
};

/** 誕生日を迎えた後 (年齢が自動で増える) */
export const AfterBirthday: Story = {
  name: "誕生日の後 (2027-08-09)",
  args: { now: new Date("2027-08-09T00:00:00+09:00") },
};

export const Narrow: Story = {
  name: "狭い画面",
  globals: { viewport: { value: "mobile2", isRotated: false } },
};

export const Dark: Story = {
  name: "ダーク",
  globals: { theme: "dark" },
};
