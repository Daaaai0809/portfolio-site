import { Button } from "@portfolio/ui/components";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { TagResponse } from "../../../controller/tag/schema";
import { createMockApi, sampleTags } from "../shared/fixtures";
import { TagFormDialog } from "./tag-form-dialog";

/**
 * タグの作成・編集のフォーム (モーダル)
 *
 * - タグ名は必須で、ほかのタグと重複できない。誤りはタグ名の欄に表示する
 *   (story では空欄、または「React」など既存のタグ名で保存すると確認できる)
 * - ブログに付いているタグを編集するときは、表示が変わるブログの件数を添える
 */
const meta = {
  title: "Tag/TagFormDialog",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Demo = ({ tag }: { tag?: TagResponse }) => {
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<TagResponse | null>(null);
  const [api] = useState(() => createMockApi(sampleTags));
  return (
    <>
      <Button onClick={() => setOpen(true)}>{tag ? "編集を開く" : "追加を開く"}</Button>
      {saved ? <p>保存しました: {saved.name}</p> : null}
      <TagFormDialog
        open={open}
        tag={tag}
        onClose={() => setOpen(false)}
        onSubmit={(input) => (tag ? api.update(tag.id, input) : api.create(input))}
        onSaved={(value) => {
          setSaved(value);
          setOpen(false);
        }}
      />
    </>
  );
};

/** 作成 (空のフォーム) */
export const Create: Story = {
  render: () => <Demo />,
};

/** 編集 (ブログに付いているタグ) */
export const Edit: Story = {
  render: () => <Demo tag={sampleTags[2]} />,
};

/** 編集 (どのブログにも付いていないタグ) */
export const EditUnused: Story = {
  render: () => <Demo tag={sampleTags[3]} />,
};
