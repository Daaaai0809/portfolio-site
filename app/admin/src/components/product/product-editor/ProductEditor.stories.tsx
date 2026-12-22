import "@portfolio/markdown/styles";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { ProductResponse } from "../../../controller/product/schema";
import { createMockApi, sampleProduct, sampleTechnologies } from "../shared/fixtures";
import { ProductEditor } from "./product-editor";

/**
 * Product のエディタ (admin の /products/new・/products/:id の本体)
 *
 * - タイトル・サムネイル (任意・5 枚まで)・概要 (Markdown)・使用技術 (アイコン付き・複数選択)・公開状態 (トグル)
 * - サムネイルは「画像を追加」でまとめて選べ、ドラッグか ← → で並べ替える。追加と並べ替えは保存すると反映する
 * - サムネイルの「削除」は、「未保存」の画像なら選択を取り消すだけ、登録済みの画像なら確認してすぐに削除する (編集中のほかの項目は残る)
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

/** 編集 (サムネイル 3 枚・公開済み)。「プレビュー」のタブで変換結果を確認できる */
export const Edit: Story = {
  args: { product: sampleProduct },
};

/** 使用技術がまだ 1 つもない (名前を加えて保存時に登録する) */
export const NoTechnologies: Story = {
  args: { technologies: [] },
};

/** サムネイルが上限の 5 枚 (「画像を追加」を押せない) */
export const FullThumbnails: Story = {
  args: {
    product: {
      ...sampleProduct,
      thumbnails: [...sampleProduct.thumbnails, ...sampleProduct.thumbnails.slice(0, 2)].map(
        ({ url }, i) => ({ id: `thumbnail-${i}`, url }),
      ),
    },
  },
};

/** サムネイルの削除に失敗する。確認のモーダルにエラーを表示し、画像は残る */
export const DeleteThumbnailFailure: Story = {
  args: { product: sampleProduct, api: createMockApi({ fail: ["deleteThumbnail"] }) },
};

/** 保存に失敗する (通信の失敗)。トーストで知らせ、入力は残る */
export const SaveFailure: Story = {
  args: { product: sampleProduct, api: createMockApi({ fail: ["update"] }) },
};
