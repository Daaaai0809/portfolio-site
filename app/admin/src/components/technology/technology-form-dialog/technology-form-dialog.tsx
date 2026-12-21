import { Button, ImageField, Modal, TextField } from "@portfolio/ui/components";
import type { FieldErrors, Result } from "@portfolio/schema";
import { type FormEvent, useState } from "react";
import * as styles from "../../../styles/technologies.css";
import type { TechnologyResponse } from "../../../controller/technology/schema";

export type TechnologyFormDialogProps = {
  open: boolean;
  /** 編集する使用技術。未指定なら作成 */
  technology?: TechnologyResponse;
  onClose: () => void;
  /** フォームの内容 (multipart/form-data) を保存する */
  onSubmit: (form: FormData) => Promise<Result<TechnologyResponse>>;
  /** 保存に成功したとき (ダイアログは閉じる) */
  onSaved: (technology: TechnologyResponse) => void;
};

const FORM_ID = "technology-form";

/** フォームの欄 (この欄のエラーは欄に表示し、モーダル上部には重ねて出さない) */
const FIELDS = ["name", "icon"];

/** 使用技術の作成・編集のフォーム (モーダル)。必須・重複・画像の誤りはフィールドごとに表示する */
export const TechnologyFormDialog = ({
  open,
  technology,
  onClose,
  onSubmit,
  onSaved,
}: TechnologyFormDialogProps) => {
  const [errors, setErrors] = useState<FieldErrors>({});
  /** 保存の失敗のうち、フォームの欄に出せないもの (通信の失敗など)。トーストはモーダルの後ろに隠れるため、モーダル内に表示する */
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const close = () => {
    setErrors({});
    setFailure(null);
    onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setFailure(null);
    try {
      const result = await onSubmit(new FormData(form));
      if (result.ok) {
        setErrors({});
        onSaved(result.data);
        return;
      }
      const fieldErrors = result.error.fieldErrors ?? {};
      setErrors(fieldErrors);
      // NOTE: 欄に理由を出せるときは、同じ内容を重ねて出さない
      setFailure(FIELDS.some((field) => fieldErrors[field]) ? null : result.error.message);
    } finally {
      setPending(false);
    }
  };

  const editing = technology !== undefined;
  const hasIcon = editing && technology.iconKey !== null;

  return (
    <Modal
      id="technology-form-dialog"
      open={open}
      onClose={close}
      title={editing ? "使用技術を編集" : "使用技術を追加"}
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
      {/* NOTE: 開くたび (作成・別の使用技術の編集) に入力を初期値に戻すため、key で作り直す */}
      {open ? (
        <form
          key={technology?.id ?? "new"}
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
            label="技術名"
            required
            description={
              editing && technology.productCount > 0
                ? `この技術を使った ${technology.productCount} 件の Product の表示も変わります`
                : undefined
            }
            defaultValue={technology?.name ?? ""}
            errors={errors}
            disabled={pending}
            autoFocus
          />
          <ImageField
            name="icon"
            label="アイコン"
            defaultSrc={hasIcon ? technology.iconUrl : undefined}
            description="PNG / JPEG / WebP / SVG (5MB まで)。未設定ならデフォルトのアイコンを表示します"
            errors={errors}
            disabled={pending}
          />
          {hasIcon ? (
            <label className={styles.checkbox}>
              <input type="checkbox" name="removeIcon" disabled={pending} />
              登録済みのアイコンを外す (新しい画像を選んだときは差し替えます)
            </label>
          ) : null}
        </form>
      ) : null}
    </Modal>
  );
};
