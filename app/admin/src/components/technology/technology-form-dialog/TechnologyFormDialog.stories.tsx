import { Button } from "@portfolio/ui/components";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { TechnologyResponse } from "../../../controller/technology/schema";
import { createMockApi, sampleTechnologies } from "../shared/fixtures";
import { TechnologyFormDialog } from "./technology-form-dialog";

/**
 * 使用技術の作成・編集のフォーム (モーダル)
 *
 * - 技術名は必須で、ほかの使用技術と重複できない。誤りは技術名の欄に表示する
 *   (story では空欄、または「React」など既存の技術名で保存すると確認できる)
 * - アイコンは任意。画像を選ぶとプレビューし、登録済みのアイコンは差し替え・外すことができる
 * - Product で使われている技術を編集するときは、表示が変わる Product の件数を添える
 */
const meta = {
  title: "Technology/TechnologyFormDialog",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Demo = ({ technology }: { technology?: TechnologyResponse }) => {
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<TechnologyResponse | null>(null);
  const [api] = useState(() => createMockApi(sampleTechnologies));
  return (
    <>
      <Button onClick={() => setOpen(true)}>{technology ? "編集を開く" : "追加を開く"}</Button>
      {saved ? <p>保存しました: {saved.name}</p> : null}
      <TechnologyFormDialog
        open={open}
        technology={technology}
        onClose={() => setOpen(false)}
        onSubmit={(form) => (technology ? api.update(technology.id, form) : api.create(form))}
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

/** 編集 (アイコンが登録済みで、Product で使われている技術) */
export const Edit: Story = {
  render: () => <Demo technology={sampleTechnologies[3]} />,
};

/** 編集 (アイコン未設定・どの Product にも使われていない技術) */
export const EditWithoutIcon: Story = {
  render: () => <Demo technology={{ ...sampleTechnologies[4]!, productCount: 0 }} />,
};
