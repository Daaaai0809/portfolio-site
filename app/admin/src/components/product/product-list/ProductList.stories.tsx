import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { createMockApi, samplePage, sampleState, sampleTechnologies } from "../shared/fixtures";
import type { ProductListState } from "../shared/list-query";
import { ProductList } from "./product-list";

/**
 * Product の一覧 (admin の /products の本体。pages/products/index.tsx から使う)
 *
 * - 各行にサムネイル (未設定は「なし」)・タイトル・状態・使用技術 (アイコン付き)・投稿日・編集日・閲覧数を表示する
 * - タイトルは「検索」(Enter) で、使用技術 (複数・AND)・状態・並び順・表示件数は選んだときに反映する
 * - 検索条件は URL のクエリで持つ。アプリでは条件を変えるとその URL に移り、ページの loader が検索し直す
 *   (story では検索せず、移る先の URL を画面の上に表示する)
 * - 各行の「⋯」メニューから編集・削除する。削除は確認のモーダルののち行い、結果はトーストで知らせる
 */
const meta = {
  title: "Product/ProductList",
  component: ProductList,
  args: {
    page: samplePage(),
    state: sampleState(),
    technologies: sampleTechnologies,
    navigate: () => {},
    refresh: () => {},
    api: createMockApi(),
  },
  render: (args) => <Demo {...args} />,
} satisfies Meta<typeof ProductList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 移る先の URL を表示する (story では検索しない) */
const Demo = (args: Parameters<typeof ProductList>[0]) => {
  const [href, setHref] = useState<string | null>(null);
  const [state, setState] = useState<ProductListState>(args.state);
  return (
    <>
      {href ? <p style={{ marginBottom: "1rem", fontSize: "0.8rem" }}>移る先: {href}</p> : null}
      <ProductList
        {...args}
        state={state}
        navigate={(next) => {
          setHref(next);
          const params = new URL(next, "http://localhost").searchParams;
          setState((current) => ({
            ...current,
            keyword: params.get("keyword") ?? undefined,
            technologyIds: params.getAll("technology"),
            status: (params.get("status") ?? undefined) as ProductListState["status"],
          }));
        }}
        refresh={() => setHref("(一覧を取り直す)")}
      />
    </>
  );
};

/** サムネイルなし・下書きを含む 3 件 */
export const Default: Story = {};

/** 絞り込み中 (使用技術・状態) */
export const Filtered: Story = {
  args: {
    state: sampleState({
      keyword: "ポートフォリオ",
      technologyIds: [sampleTechnologies[0]?.id ?? ""],
      status: "published",
    }),
  },
};

/** 多くのページがある (ページ送り) */
export const ManyPages: Story = {
  args: { page: samplePage(undefined, { page: 5, total: 230 }), state: sampleState({ page: 5 }) },
};

/** 条件に合う Product がない */
export const NoResults: Story = {
  args: { page: samplePage([]), state: sampleState({ keyword: "存在しない" }) },
};

/** Product が 0 件 */
export const Empty: Story = {
  args: { page: samplePage([]) },
};

/** 削除に失敗する。失敗は確認のモーダル内に表示し、モーダルは開いたまま */
export const DeleteFailure: Story = {
  args: { api: createMockApi({ fail: ["delete"] }) },
};
