import {
  Button,
  DateField,
  ImageField,
  Modal,
  TextareaField,
  TextField,
} from "@portfolio/ui/components";
import type { FieldErrors, Result } from "@portfolio/schema";
import { type FormEvent, useState } from "react";
import * as styles from "../../../styles/careers.css";
import type { CareerResponse } from "../../../controller/career/schema";

export type CareerFormDialogProps = {
  open: boolean;
  /** 編集する経歴。未指定なら作成 */
  career?: CareerResponse;
  onClose: () => void;
  /** フォームの内容 (multipart/form-data) を保存する */
  onSubmit: (form: FormData) => Promise<Result<CareerResponse>>;
  /** 保存に成功したとき (ダイアログは閉じる) */
  onSaved: (career: CareerResponse) => void;
};

const FORM_ID = "career-form";

/** 経歴の作成・編集のフォーム (モーダル)。入力の誤りはフィールドごとに表示する */
export const CareerFormDialog = ({
  open,
  career,
  onClose,
  onSubmit,
  onSaved,
}: CareerFormDialogProps) => {
  const [errors, setErrors] = useState<FieldErrors>({});
  /** 保存の失敗 (入力の誤り以外も含む)。トーストはモーダルの後ろに隠れるため、モーダル内に表示する */
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const close = () => {
    setErrors({});
    setFailure(null);
    onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    setPending(true);
    setFailure(null);
    try {
      const result = await onSubmit(new FormData(form));
      if (result.ok) {
        setErrors({});
        onSaved(result.data);
        return;
      }
      setErrors(result.error.fieldErrors ?? {});
      setFailure(result.error.message);
    } finally {
      setPending(false);
    }
  };

  const editing = career !== undefined;
  const hasIcon = editing && career.iconKey !== null;

  return (
    <Modal
      id="career-form-dialog"
      open={open}
      onClose={close}
      title={editing ? "経歴を編集" : "経歴を追加"}
      size="lg"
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
      {/* NOTE: 開くたび (作成・別の経歴の編集) に入力を初期値に戻すため、key で作り直す */}
      {open ? (
        <form
          key={career?.id ?? "new"}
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
          <ImageField
            name="icon"
            label="アイコン"
            defaultSrc={hasIcon ? career.iconUrl : undefined}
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
          <TextField
            name="organization"
            label="組織名"
            required
            defaultValue={career?.organization ?? ""}
            errors={errors}
            disabled={pending}
            autoFocus
          />
          <TextField
            name="department"
            label="部署・所属名"
            defaultValue={career?.department ?? ""}
            errors={errors}
            disabled={pending}
          />
          <TextareaField
            name="summary"
            label="概要"
            rows={4}
            defaultValue={career?.summary ?? ""}
            errors={errors}
            disabled={pending}
          />
          <div className={styles.dateRow}>
            <DateField
              name="startDate"
              label="開始日"
              required
              defaultValue={career?.startDate ?? ""}
              errors={errors}
              disabled={pending}
            />
            <DateField
              name="endDate"
              label="終了日"
              description="空欄なら「現在所属中」として表示します"
              defaultValue={career?.endDate ?? ""}
              errors={errors}
              disabled={pending}
            />
          </div>
        </form>
      ) : null}
    </Modal>
  );
};
