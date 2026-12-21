import type { Meta, StoryObj } from "@storybook/react-vite";
import { ListQueryForm } from "./list-query-form";

type Args = {
  keyword: string;
  showKeyword: boolean;
};

const selects = [
  {
    name: "sort",
    label: "並び替え",
    value: "publishedAt",
    options: [
      { value: "publishedAt", label: "投稿日" },
      { value: "updatedAt", label: "編集日" },
      { value: "views", label: "閲覧数" },
    ],
  },
  {
    name: "order",
    label: "順序",
    value: "desc",
    options: [
      { value: "desc", label: "降順" },
      { value: "asc", label: "昇順" },
    ],
  },
  {
    name: "perPage",
    label: "表示件数",
    value: "20",
    options: [20, 50, 100].map((n) => ({ value: String(n), label: `${n} 件` })),
  },
];

/**
 * 一覧の検索条件のフォーム (@portfolio/ui/components の ListQueryForm)
 *
 * - GET のフォーム。キーワードは「検索」(Enter) で、選択肢は選んだときにすぐ送信する (JS が動く island で使う)
 * - JS がなくても「検索」ですべての条件を送れる。page は送らないため、送信すると 1 ページ目に戻る
 * - hidden で、ほかの条件 (選択中のタグなど) を送信時に保つ
 *
 * NOTE: story では送信先を # にしているため、送信すると Storybook の iframe の URL のクエリが変わる
 */
const meta = {
  title: "Components/ListQueryForm",
  args: { keyword: "", showKeyword: true },
  render: ({ keyword, showKeyword }) => (
    <ListQueryForm
      action="#"
      label="ブログの検索"
      keyword={
        showKeyword
          ? { name: "q", label: "タイトル", value: keyword, placeholder: "タイトルの一部" }
          : undefined
      }
      selects={selects}
      hidden={[{ name: "tag", value: "example" }]}
    />
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** キーワードを入力済み */
export const WithKeyword: Story = { args: { keyword: "Cloudflare" } };

/** キーワードなし (選択肢と送信ボタンだけ) */
export const SelectsOnly: Story = { args: { showKeyword: false } };
