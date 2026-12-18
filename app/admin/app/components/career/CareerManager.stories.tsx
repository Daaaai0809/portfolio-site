import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderJsx } from "../render";
import { CareerManager } from "./career-manager";
import { createMockApi, sampleCareers } from "./fixtures";

/**
 * 経歴の管理画面 (admin の /careers の本体。app/islands/career-manager.tsx から使う)
 *
 * - 一覧は Home に表示する順。ドラッグか ↑↓ ボタンで並べ替え、「並び順を保存」で保存する (保存するまでは「取り消す」で戻せる)
 * - 「経歴を追加」「編集」はモーダルのフォーム、「削除」は確認のモーダルを開く。結果はトーストで知らせる
 * - story では保存先をメモリ上のモックにしている (少し待ってから結果を返す)
 */
const meta = {
  title: "Career/CareerManager",
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** 経歴が 3 件ある状態。追加・編集・削除・並べ替えを試せる */
export const Default: Story = {
  render: () =>
    renderJsx(<CareerManager initialCareers={sampleCareers} api={createMockApi(sampleCareers)} />),
};

/** 経歴が 0 件 */
export const Empty: Story = {
  render: () => renderJsx(<CareerManager initialCareers={[]} api={createMockApi([])} />),
};

/** 保存に失敗する (並べ替えは競合、ほかは通信の失敗)。トーストでエラーを知らせ、ダイアログは開いたまま */
export const Failure: Story = {
  render: () =>
    renderJsx(
      <CareerManager
        initialCareers={sampleCareers}
        api={createMockApi(sampleCareers, { fail: ["create", "update", "delete", "reorder"] })}
      />,
    ),
};
