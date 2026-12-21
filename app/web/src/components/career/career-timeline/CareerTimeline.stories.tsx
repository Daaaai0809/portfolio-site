import type { Meta, StoryObj } from "@storybook/react-vite";
import * as s from "../../../styles/career-timeline.stories.css";
import { CareerTimeline, type CareerTimelineItem } from "./career-timeline";

/** 経歴のアイコンが未設定のときの URL (web の public/images/default-icon.svg。Storybook も同じパスで配信する) */
const DEFAULT_ICON_URL = "/images/default-icon.svg";

const icon = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${color}"/><text x="48" y="60" fill="#fff" font-family="sans-serif" font-size="36" text-anchor="middle">${label}</text></svg>`,
  )}`;

const current: CareerTimelineItem = {
  id: "1",
  iconUrl: icon("E", "#6f1e9b"),
  organization: "株式会社 Example",
  department: "プロダクト開発部",
  summary:
    "Web アプリケーションの設計・開発を担当。Void と Cloudflare Workers を使ったサービスの立ち上げから運用まで関わる。",
  startDate: "2026-04-01",
  endDate: null,
};

const careers: CareerTimelineItem[] = [
  current,
  {
    id: "2",
    iconUrl: icon("S", "#210033"),
    organization: "Sample Inc.",
    department: "バックエンドチーム",
    summary: "決済まわりの API の開発・保守。",
    startDate: "2025-10-01",
    endDate: "2026-03-31",
  },
  {
    id: "3",
    iconUrl: icon("S", "#210033"),
    organization: "Sample Inc.",
    department: "インターン",
    summary: "社内ツールの改善。",
    startDate: "2025-04-01",
    endDate: "2025-09-30",
  },
  {
    id: "4",
    iconUrl: DEFAULT_ICON_URL,
    organization: "〇〇大学",
    department: "情報工学科",
    summary: null,
    startDate: "2022-04-01",
    endDate: "2026-03-31",
  },
];

/**
 * 経歴のタイムライン (web の Home の経歴セクションで使う)
 *
 * 隣り合うカードの所属開始日の年が異なるときは、間に年の区切りを置く。並び順は渡された順のまま。
 * 画面内に入ったときにカードを上から順にアニメーションで表示する (「画面外から表示」の story でスクロールして確認する)。
 * prefers-reduced-motion: reduce・JS が動かない環境では最初から表示する。
 *
 * NOTE: web では island から使う (表示の開始は IntersectionObserver で切り替えるため)
 */
const meta = {
  title: "Career/CareerTimeline",
  component: CareerTimeline,
  args: { items: careers },
  decorators: [
    (Story) => (
      <div className={s.container}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CareerTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 年を跨ぐ経歴が続く (2026 → 2025 → 2025 → 2022)。年が変わるカードの前に区切りを置く */
export const CrossYears: Story = {
  name: "年を跨ぐ",
};

/** 同じ年に始まった経歴が続くときは、年の区切りを置かない */
export const SameYear: Story = {
  name: "年を跨がない",
  args: {
    items: [
      {
        id: "a",
        iconUrl: icon("S", "#210033"),
        organization: "Sample Inc.",
        department: "バックエンドチーム",
        summary: "同じ年に始まった経歴が続くときは、年の区切りを置かない。",
        startDate: "2025-10-01",
        endDate: null,
      },
      {
        id: "b",
        iconUrl: icon("S", "#210033"),
        organization: "Sample Inc.",
        department: "インターン",
        summary: null,
        startDate: "2025-04-01",
        endDate: "2025-09-30",
      },
    ],
  },
};

/** 終了日なし (現在所属中) は `~ 現在` と表示する */
export const Ongoing: Story = {
  name: "終了日なし (現在)",
  args: { items: [current] },
};

/** アイコンが未設定の経歴はデフォルトのアイコン (Usecase が返す URL) を表示する。部署・概要がない経歴も含む */
export const NoIcon: Story = {
  name: "アイコン・部署・概要なし",
  args: {
    items: [
      {
        id: "x",
        iconUrl: DEFAULT_ICON_URL,
        organization: "アイコンを設定していない組織",
        department: null,
        summary: null,
        startDate: "2024-04-01",
        endDate: null,
      },
      {
        id: "y",
        iconUrl: DEFAULT_ICON_URL,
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

/** 下にスクロールしてタイムラインが画面内に入ると、カードが上から順に表示される */
export const RevealOnScroll: Story = {
  name: "画面外から表示",
  decorators: [
    (Story) => (
      <>
        <div className={s.spacer}>
          下にスクロールすると、タイムラインが画面内に入ったときに表示される
        </div>
        <Story />
      </>
    ),
  ],
};
