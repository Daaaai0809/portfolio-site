import "@portfolio/markdown/styles";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { BlogResponse } from "../../../controller/blog/schema";
import { BlogEditor } from "./blog-editor";
import { createMockApi, createMockTagApi, sampleBlog, sampleTags } from "../shared/fixtures";

/**
 * ブログのエディタ (admin の /blogs/new・/blogs/:id の本体)
 *
 * - タイトル・本文 (Markdown)・タグ (複数選択)・公開状態 (トグル)
 * - 本文の上の記法の挿入ボタンで、リスト・表・コード・数式・リンクカード・脚注・折りたたみを挿入できる
 *   (文字を選択していれば、その文字に記法を当てる。「元に戻す」で戻せる)
 * - 「画像」「動画」はファイルを選んでアップロードし、ラベル付きの画像の記法 `![説明](URL){ラベル}` で挿入する。「YouTube」は URL を入力して挿入する
 *   (story では Storybook の dev サーバーに一時的に置き、その URL を挿入する。プレビューで表示を確認できる)
 * - タグの下の欄から新しいタグを作れる。作ったタグは選んだ状態になる (story では既存のタグ名を入れると重複のエラー)
 * - 本文は「編集 / プレビュー」のタブで切り替える。プレビューは公開サイトと同じ Markdown コンポーネントで描画し、
 *   「URL だけの行」はリンクカードになる (story では OGP をモックで返す)
 * - タイトル・本文が空だとフィールドごとにエラーを表示する。保存の結果はトーストで知らせる
 * - 編集では、AI で生成した要約 (RSS の一覧に載る) を表示する。本文を変えて保存すると、生成し直すまで「まだありません」になる
 * - 新規作成は保存すると作成したブログの編集ページに移る (story では画面の上に表示する)。編集は保存してもそのまま
 */
const meta = {
  title: "Blog/BlogEditor",
  component: BlogEditor,
  args: { tags: sampleTags, onCreated: () => {}, api: createMockApi(), tagApi: createMockTagApi() },
  render: (args) => <Demo {...args} />,
} satisfies Meta<typeof BlogEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

const Demo = (args: Parameters<typeof BlogEditor>[0]) => {
  const [created, setCreated] = useState<BlogResponse | null>(null);
  return (
    <>
      {created ? (
        <p style={{ marginBottom: "1rem", fontSize: "0.8rem" }}>
          作成したブログの編集ページ (/blogs/{created.id}) に移ります
        </p>
      ) : null}
      <BlogEditor {...args} onCreated={setCreated} />
    </>
  );
};

/** 新規作成 (空のフォーム) */
export const Create: Story = {};

/** 編集 (公開済みのブログ)。「プレビュー」のタブで変換結果を確認できる */
export const Edit: Story = {
  args: { blog: sampleBlog },
};

/** 公開済みで、要約がまだない (生成中・生成に失敗した) */
export const NoSummary: Story = {
  args: { blog: { ...sampleBlog, summary: null } },
};

/** 下書き (要約は公開してから生成する) */
export const Draft: Story = {
  args: { blog: { ...sampleBlog, status: "draft", publishedAt: null, summary: null } },
};

/** タグがまだ 1 つもない */
export const NoTags: Story = {
  args: { tags: [] },
};

/** 保存に失敗する (通信の失敗)。トーストで知らせ、入力は残る */
export const SaveFailure: Story = {
  args: { blog: sampleBlog, api: createMockApi({ fail: ["update"] }) },
};
