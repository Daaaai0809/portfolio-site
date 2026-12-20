import { Button, Modal, TextField } from "@portfolio/ui/components";
import type { FieldErrors, Result } from "@portfolio/schema";
import { type FormEvent, useState } from "react";
import * as styles from "../../../styles/tags.css";
import type { TagFormInput, TagOutput } from "../../../usecase/tag/tagInteractor";

export type TagFormDialogProps = {
  open: boolean;
  /** 編集するタグ。未指定なら作成 */
  tag?: TagOutput;
  onClose: () => void;
  /** フォームの内容を保存する */
  onSubmit: (input: TagFormInput) => Promise<Result<TagOutput>>;
  /** 保存に成功したとき (ダイアログは閉じる) */
  onSaved: (tag: TagOutput) => void;
};

const FORM_ID = "tag-form";

/** タグの作成・編集のフォーム (モーダル)。必須・重複などの誤りはタグ名の欄に表示する */
export const TagFormDialog = ({ open, tag, onClose, onSubmit, onSaved }: TagFormDialogProps) => {
  const [errors, setErrors] = useState<FieldErrors>({});
  /** 保存の失敗のうち、タグ名の欄に出せないもの (通信の失敗など)。トーストはモーダルの後ろに隠れるため、モーダル内に表示する */
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const close = () => {
    setErrors({});
    setFailure(null);
    onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("name");
    setPending(true);
    setFailure(null);
    try {
      const result = await onSubmit({ name: typeof value === "string" ? value : "" });
      if (result.ok) {
        setErrors({});
        onSaved(result.data);
        return;
      }
      const fieldErrors = result.error.fieldErrors ?? {};
      setErrors(fieldErrors);
      // NOTE: タグ名の欄に理由を出せるときは、同じ内容を重ねて出さない
      setFailure(fieldErrors.name ? null : result.error.message);
    } finally {
      setPending(false);
    }
  };

  const editing = tag !== undefined;

  return (
    <Modal
      id="tag-form-dialog"
      open={open}
      onClose={close}
      title={editing ? "タグを編集" : "タグを追加"}
      locked={pending}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={pending}>
            キャンセル
          </Button>
          <Button type="submit" form={FORM_ID} loading={pending}>
            保存
          </Button>
        </>
      }
    >
      {/* NOTE: 開くたび (作成・別のタグの編集) に入力を初期値に戻すため、key で作り直す */}
      {open ? (
        <form
          key={tag?.id ?? "new"}
          id={FORM_ID}
          className={styles.form}
          onSubmit={submit}
          noValidate
        >
          {failure ? (
            <p className={styles.dialogError} role="alert">
              保存できませんでした: {failure}
            </p>
          ) : null}
          <TextField
            name="name"
            label="タグ名"
            required
            description={
              editing && tag.blogCount > 0
                ? `このタグが付いている ${tag.blogCount} 件のブログの表示も変わります`
                : undefined
            }
            defaultValue={tag?.name ?? ""}
            errors={errors}
            disabled={pending}
            autoFocus
          />
        </form>
      ) : null}
    </Modal>
  );
};
