import type { ReactNode } from "react";
import { useState } from "react";
import { Button } from "../button";
import { Modal } from "./modal";

export type ConfirmDialogProps = {
  id: string;
  open: boolean;
  /** キャンセル・Esc・背景のクリック、または onConfirm の成功で呼ばれる。open を false にする */
  onClose: () => void;
  /**
   * OK で呼ばれる。Promise を返すと完了まで OK を loading にし、ほかの操作で閉じなくする。
   * 成功したら閉じ、失敗 (reject) したら開いたままにする (エラーの表示は呼び出し側で行う)
   */
  onConfirm: () => unknown;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger: 削除など取り消せない操作。OK を danger にし、最初のフォーカスをキャンセルにする */
  tone?: "primary" | "danger";
  /** OK を押せなくする (確認に必要な情報を読み込み中など) */
  confirmDisabled?: boolean;
};

/** 確認用のモーダル (OK / キャンセル) */
export const ConfirmDialog = ({
  id,
  open,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = "OK",
  cancelLabel = "キャンセル",
  tone = "primary",
  confirmDisabled = false,
}: ConfirmDialogProps) => {
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    setPending(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      // NOTE: 失敗したときは開いたままにし、もう一度 OK を押せるようにする
    } finally {
      setPending(false);
    }
  };

  const danger = tone === "danger";

  return (
    <Modal
      id={id}
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      closeButton={false}
      locked={pending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending} autoFocus={danger}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={confirm}
            loading={pending}
            disabled={confirmDisabled}
            autoFocus={!danger}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
};
