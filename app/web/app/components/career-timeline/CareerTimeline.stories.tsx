import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../../../.storybook/render";
import { CareerTimeline, type CareerTimelineItem } from "./career-timeline";
import * as s from "./career-timeline.stories.css";

type Args = { items: CareerTimelineItem[] };

const icon = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${color}"/><text x="48" y="60" fill="#fff" font-family="sans-serif" font-size="36" text-anchor="middle">${label}</text></svg>`,
  )}`;

const current: CareerTimelineItem = {
  id: "1",
  icon: icon("E", "#6f1e9b"),
  organization: "株式会社 Example",
  department: "プロダクト開発部",
  summary:
    "Web アプリケーションの設計・開発を担当。HonoX と Cloudflare Workers を使ったサービスの立ち上げから運用まで関わる。",
  startDate: "2026-04-01",
};

const careers: CareerTimelineItem[] = [
  current,
  {
    id: "2",
    icon: icon("S", "#210033"),
    organization: "Sample Inc.",
    department: "バックエンドチーム",
    summary: "決済まわりの API の開発・保守。",
    startDate: "2025-10-01",
    endDate: "2026-03-31",
  },
  {
    id: "3",
    icon: icon("S", "#210033"),
    organization: "Sample Inc.",
    department: "インターン",
    summary: "社内ツールの改善。",
    startDate: "2025-04-01",
    endDate: "2025-09-30",
  },
  {
    id: "4",
    organization: "〇〇大学",
    department: "情報工学科",
    startDate: "2022-04-01",
    endDate: "2026-03-31",
  },
];

/**
 * 経歴のタイムライン (@portfolio/ui/components の CareerTimeline)
 *
 * 隣り合うカードの所属開始日の年が異なるときは、間に年の区切りを置く。並び順は渡された順のまま。
 * 画面内に入ったときにカードを上から順にアニメーションで表示する (「画面外から表示」の story でスクロールして確認する)。
 * prefers-reduced-motion: reduce・JS が動かない環境では最初から表示する。
 *
 * NOTE: アプリでは island から使う (表示の開始は IntersectionObserver で切り替えるため)
 */
const meta = {
  title: "Components/CareerTimeline",
  args: { items: careers },
  render: (args) =>
    renderJsx(
      <div class={s.container}>
        <CareerTimeline items={args.items} />
      </div>,
    ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const CrossYears: Story = {
  name: "年を跨ぐ",
};

export const SameYear: Story = {
  name: "年を跨がない",
  args: {
    items: [
      {
        id: "a",
        organization: "Sample Inc.",
        department: "バックエンドチーム",
        summary: "同じ年に始まった経歴が続くときは、年の区切りを置かない。",
        startDate: "2025-10-01",
      },
      {
        id: "b",
        organization: "Sample Inc.",
        department: "インターン",
        startDate: "2025-04-01",
        endDate: "2025-09-30",
      },
    ],
  },
};

export const Ongoing: Story = {
  name: "終了日なし (現在)",
  args: { items: [current] },
};

export const NoIcon: Story = {
  name: "アイコン・部署・概要なし",
  args: {
    items: [
      { id: "x", organization: "アイコンを設定していない組織", startDate: "2024-04-01" },
      {
        id: "y",
        organization: "部署・概要だけある組織",
        department: "開発部",
        summary: "アイコンが未設定のときはデフォルトのアイコンを表示する。",
        startDate: "2023-04-01",
        endDate: "2024-03-31",
      },
    ],
  },
};

export const Light: Story = {
  name: "ライト",
  globals: { theme: "light" },
};

export const Dark: Story = {
  name: "ダーク",
  globals: { theme: "dark" },
};

export const RevealOnScroll: Story = {
  name: "画面外から表示",
  render: (args) =>
    renderJsx(
      <div class={s.container}>
        <div class={s.spacer}>
          下にスクロールすると、タイムラインが画面内に入ったときに表示される
        </div>
        <CareerTimeline items={args.items} />
      </div>,
    ),
};
