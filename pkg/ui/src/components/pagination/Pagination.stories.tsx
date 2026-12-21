import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { Pagination, type PaginationLinkComponent } from "./pagination";

type Args = {
  page: number;
  total: number;
  perPage: number;
  siblings: number;
  showSummary: boolean;
};

/**
 * ページ送り (@portfolio/ui/components の Pagination)
 *
 * 一覧 (ブログ・Product など) の下に置くページ送り。ページ番号はリンク (hrefFor で URL を作る) で、JavaScript がなくても動く。
 * この story ではページを移らずに確かめられるよう、linkComponent でクリックを横取りしている
 */
const meta = {
  title: "Components/Pagination",
  args: { page: 1, total: 245, perPage: 20, siblings: 2, showSummary: true },
  argTypes: {
    page: { control: { type: "number", min: 1 } },
    total: { control: { type: "number", min: 0 } },
    perPage: { control: "inline-radio", options: [20, 50, 100] },
    siblings: { control: { type: "number", min: 0, max: 4 } },
  },
  render: function Render({ page: initialPage, total, perPage, siblings, showSummary }) {
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const [page, setPage] = useState(initialPage);
    useEffect(() => setPage(Math.min(initialPage, totalPages)), [initialPage, totalPages]);
    const Link: PaginationLinkComponent = ({ href, ...props }) => (
      <a
        {...props}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          setPage(Number(new URL(href, "https://example.com").searchParams.get("page")));
        }}
      />
    );
    return (
      <Pagination
        page={page}
        totalPages={totalPages}
        total={showSummary ? total : undefined}
        perPage={showSummary ? perPage : undefined}
        siblings={siblings}
        hrefFor={(target) => `?page=${target}`}
        linkComponent={Link}
      />
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 中ほどのページ (前後を省略する) */
export const Middle: Story = { args: { page: 7 } };

/** 1 ページだけ (件数の表示のみ) */
export const SinglePage: Story = { args: { total: 12 } };

/** 0 件 */
export const Empty: Story = { args: { total: 0 } };
