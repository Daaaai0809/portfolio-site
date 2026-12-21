import type { Meta, StoryObj } from "@storybook/react-vite";
import { CareerManager } from "./career-manager";
import { createMockApi, sampleCareers } from "../shared/fixtures";

/**
 * 経歴の管理画面 (admin の /careers の本体。pages/careers.tsx から使う)
 *
 * - 一覧は Home に表示する順。ドラッグか ↑↓ ボタンで並べ替え、「並び順を保存」で保存する (保存するまでは「取り消す」で戻せる)
 * - 「経歴を追加」「編集」はモーダルのフォーム、「削除」は確認のモーダルを開く。成功はトーストで知らせ、失敗はモーダル内に表示する
 * - 並び順の保存中は追加・編集・削除できない
 * - story では保存先をメモリ上のモックにしている (少し待ってから結果を返す)
 */
const meta = {
  title: "Career/CareerManager",
  component: CareerManager,
} satisfies Meta<typeof CareerManager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 経歴が 3 件ある状態。追加・編集・削除・並べ替えを試せる */
export const Default: Story = {
  args: { initialCareers: sampleCareers, api: createMockApi(sampleCareers) },
};

/** 経歴が 0 件 */
export const Empty: Story = {
  args: { initialCareers: [], api: createMockApi([]) },
};

/** 保存に失敗する (並べ替えは競合、ほかは通信の失敗)。失敗はモーダル内・トーストで知らせ、モーダルは開いたまま */
export const Failure: Story = {
  args: {
    initialCareers: sampleCareers,
    api: createMockApi(sampleCareers, { fail: ["create", "update", "delete", "reorder"] }),
  },
};
