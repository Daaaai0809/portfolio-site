import type { Meta, StoryObj } from "@storybook/react-vite";
import { TechnologyManager } from "./technology-manager";
import { createMockApi, sampleTechnologies } from "../shared/fixtures";

/**
 * 使用技術の管理画面 (admin の /technologies の本体。pages/technologies.tsx から使う)
 *
 * - 一覧は技術名の順で、アイコン・技術名・その技術を使った Product の件数 (下書きを含む) を表示する
 * - 「使用技術を追加」「編集」はモーダルのフォーム (技術名・アイコン画像)。技術名の空欄・重複は技術名の欄に表示する
 *   (story では既存の技術名を入れると重複になる)
 * - 「削除」は確認のモーダルを開き、いま紐づいている Product の件数を取り直して表示してから物理削除する
 *   (件数を取得できなければ削除できず、もう一度確認できる)
 * - 成功はトーストで知らせ、失敗はモーダル内に表示する
 * - story では保存先をメモリ上のモックにしている (少し待ってから結果を返す)
 */
const meta = {
  title: "Technology/TechnologyManager",
  component: TechnologyManager,
} satisfies Meta<typeof TechnologyManager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 使用技術が 5 件ある状態 (1 件はアイコン未設定でデフォルトアイコン)。追加・編集・削除を試せる */
export const Default: Story = {
  args: { initialTechnologies: sampleTechnologies, api: createMockApi(sampleTechnologies) },
};

/** 使用技術が 0 件 */
export const Empty: Story = {
  args: { initialTechnologies: [], api: createMockApi([]) },
};

/** 削除の確認で、いまの Product の件数を取得できない。件数を確認できるまで削除できない */
export const CountFailure: Story = {
  args: {
    initialTechnologies: sampleTechnologies,
    api: createMockApi(sampleTechnologies, { fail: ["get"] }),
  },
};

/** 保存・削除に失敗する (通信の失敗)。失敗はモーダル内に表示し、モーダルは開いたまま */
export const Failure: Story = {
  args: {
    initialTechnologies: sampleTechnologies,
    api: createMockApi(sampleTechnologies, { fail: ["create", "update", "delete"] }),
  },
};
