import "@portfolio/markdown/styles";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { ProductResponse } from "../../../controller/product/schema";
import { createMockApi, sampleProduct, sampleTechnologies } from "../shared/fixtures";
import { ProductEditor } from "./product-editor";

/**
 * Product のエディタ (admin の /products/new・/products/:id の本体)
 *
 * - タイトル・サムネイル (任意。編集では「登録済みのサムネイルを外す」で外せる)・概要 (Markdown)・使用技術 (アイコン付き・複数選択)・公開状態 (トグル)
 * - 概要の上の記法の挿入ボタン・画像 / 動画のアップロード・「編集 / プレビュー」のタブはブログのエディタと同じ
 *   (story ではメディアを Storybook の dev サーバーに一時的に置き、リンクカードの OGP はモックで返す)
 * - 一覧にない使用技術は、下の欄に名前を入れて「追加」すると破線のチップになり、保存時に登録して紐付ける
 *   (登録済みの名前を入れると、その使用技術を選んだ状態にする。例: 「React」)
 * - タイトル・概要が空だとフィールドごとにエラーを表示する。保存の結果はトーストで知らせる
 * - 新規作成は保存すると作成した Product の編集ページに移る (story では画面の上に表示する)。編集は保存してもそのまま
 */
const meta = {
  title: "Product/ProductEditor",
  component: ProductEditor,
  args: { technologies: sampleTechnologies, onCreated: () => {}, api: createMockApi() },
  render: (args) => <Demo {...args} />,
} satisfies Meta<typeof ProductEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

const Demo = (args: Parameters<typeof ProductEditor>[0]) => {
  const [created, setCreated] = useState<ProductResponse | null>(null);
  return (
    <>
      {created ? (
        <p style={{ marginBottom: "1rem", fontSize: "0.8rem" }}>
          作成した Product の編集ページ (/products/{created.id}) に移ります
        </p>
      ) : null}
      <ProductEditor {...args} onCreated={setCreated} />
    </>
  );
};

/** 新規作成 (空のフォーム) */
export const Create: Story = {};

/** 編集 (サムネイルあり・公開済み)。「プレビュー」のタブで変換結果を確認できる */
export const Edit: Story = {
  args: { product: sampleProduct },
};

/** 使用技術がまだ 1 つもない (名前を加えて保存時に登録する) */
export const NoTechnologies: Story = {
  args: { technologies: [] },
};

/** 保存に失敗する (通信の失敗)。トーストで知らせ、入力は残る */
export const SaveFailure: Story = {
  args: { product: sampleProduct, api: createMockApi({ fail: ["update"] }) },
};
