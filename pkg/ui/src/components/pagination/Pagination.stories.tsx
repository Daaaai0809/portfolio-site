import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pagination } from "./pagination";

type Args = {
  page: number;
  perPage: number;
  total: number;
  showSummary: boolean;
};

/**
 * ページ送り (@portfolio/ui/components の Pagination)
 *
 * - 「N 件中 a–b 件」と、前へ・ページ番号・次へのリンクを出す。ページ番号は先頭・末尾・いまのページの前後 2 つで、間は … で省略する
 * - <a> のリンクだけで動くため、サーバーで描画するページで使える (island にしない)。リンク先は hrefFor で作る
 * - いまのページは aria-current="page"。押せない前へ・次へは aria-disabled
 */
const meta = {
  title: "Components/Pagination",
  args: { page: 3, perPage: 20, total: 245, showSummary: true },
  argTypes: {
    page: { control: { type: "number", min: 1 } },
    perPage: { control: "inline-radio", options: [20, 50, 100] },
    total: { control: { type: "number", min: 0 } },
  },
  render: ({ page, perPage, total, showSummary }) => {
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    return (
      <Pagination
        page={Math.min(page, totalPages)}
        perPage={perPage}
        total={total}
        totalPages={totalPages}
        showSummary={showSummary}
        hrefFor={(n) => `?page=${n}`}
      />
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 1 ページだけ (前へ・次へは押せない) */
export const SinglePage: Story = { args: { page: 1, total: 8 } };

/** 0 件 */
export const Empty: Story = { args: { page: 1, total: 0 } };

/** 最後のページ */
export const LastPage: Story = { args: { page: 13, total: 245 } };
