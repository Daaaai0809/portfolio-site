import { Button, Toaster } from "@portfolio/ui/components";
import type { Meta, StoryObj } from "@storybook/html-vite";
import { useState } from "hono/jsx";
import type { CareerOutput } from "../../usecase/career/careerInteractor";
import { renderJsx } from "../render";
import { CareerFormDialog } from "./career-form-dialog";
import { createMockApi, sampleCareers } from "./fixtures";

/**
 * 経歴の作成・編集のフォーム (モーダル)
 *
 * - 組織名・開始日は必須。終了日は空欄なら「現在所属中」
 * - アイコンは任意で、選ぶとプレビューを表示する。編集で登録済みのアイコンがあるときは「外す」を選べる
 * - 入力の誤りはフィールドごとに表示する (story では組織名を空にする・終了日を開始日より前にすると確認できる)
 */
const meta = {
  title: "Career/CareerFormDialog",
} satisfies Meta;

export default meta;
type Story = StoryObj;

const Demo = ({ career }: { career?: CareerOutput }) => {
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<CareerOutput | null>(null);
  const api = createMockApi(sampleCareers);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{career ? "編集を開く" : "追加を開く"}</Button>
      {saved ? <p>保存しました: {saved.organization}</p> : null}
      <CareerFormDialog
        open={open}
        career={career}
        onClose={() => setOpen(false)}
        onSubmit={(form) => (career ? api.update(career.id, form) : api.create(form))}
        onSaved={(value) => {
          setSaved(value);
          setOpen(false);
        }}
      />
      <Toaster />
    </>
  );
};

/** 作成 (空のフォーム) */
export const Create: Story = {
  render: () => renderJsx(<Demo />),
};

/** 編集 (登録済みの値とアイコン) */
export const Edit: Story = {
  render: () => renderJsx(<Demo career={sampleCareers[0]} />),
};

/** 編集 (アイコンが未設定) */
export const EditWithoutIcon: Story = {
  render: () => renderJsx(<Demo career={sampleCareers[2]} />),
};
