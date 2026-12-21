import type { Meta, StoryObj } from "@storybook/react-vite";
import { TagManager } from "./tag-manager";
import { createMockApi, sampleTags } from "../shared/fixtures";

/**
 * タグの管理画面 (admin の /tags の本体。pages/tags.tsx から使う)
 *
 * - 一覧はタグ名の順で、各タグが付いているブログの件数 (下書きを含む) を表示する
 * - 「タグを追加」「編集」はモーダルのフォーム。タグ名の空欄・重複はタグ名の欄に表示する (story では既存のタグ名を入れると重複になる)
 * - 「削除」は確認のモーダルを開き、いま紐づいているブログの件数を取り直して表示してから削除する
 *   (件数を取得できなければ削除できず、もう一度確認できる)
 * - 成功はトーストで知らせ、失敗はモーダル内に表示する
 * - story では保存先をメモリ上のモックにしている (少し待ってから結果を返す)
 */
const meta = {
  title: "Tag/TagManager",
  component: TagManager,
} satisfies Meta<typeof TagManager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** タグが 4 件ある状態。追加・編集・削除を試せる */
export const Default: Story = {
  args: { initialTags: sampleTags, api: createMockApi(sampleTags) },
};

/** タグが 0 件 */
export const Empty: Story = {
  args: { initialTags: [], api: createMockApi([]) },
};

/** 削除の確認で、いまのブログの件数を取得できない。件数を確認できるまで削除できない */
export const CountFailure: Story = {
  args: { initialTags: sampleTags, api: createMockApi(sampleTags, { fail: ["get"] }) },
};

/** 保存・削除に失敗する (通信の失敗)。失敗はモーダル内に表示し、モーダルは開いたまま */
export const Failure: Story = {
  args: {
    initialTags: sampleTags,
    api: createMockApi(sampleTags, { fail: ["create", "update", "delete"] }),
  },
};
