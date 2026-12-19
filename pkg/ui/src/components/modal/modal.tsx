import type { MouseEvent, PointerEvent, ReactNode, SyntheticEvent } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import * as styles from "./modal.css";

const FOCUSABLE =
  "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export type ModalProps = {
  /** dialog の id。タイトル・説明の id (aria-labelledby / aria-describedby) はこれを元に決める */
  id: string;
  open: boolean;
  /** Esc・背景のクリック・閉じるボタンで呼ばれる。open を false にする */
  onClose: () => void;
  title: ReactNode;
  /** タイトルの下の説明 (aria-describedby) */
  description?: ReactNode;
  children?: ReactNode;
  /** 下部のボタン等 */
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** 背景のクリックで閉じる (既定: true) */
  closeOnBackdrop?: boolean;
  /** 閉じるボタン (×) を表示する (既定: true) */
  closeButton?: boolean;
  /** true の間は Esc・背景のクリック・閉じるボタンで閉じない (処理中など) */
  locked?: boolean;
};

/**
 * モーダル (`<dialog>` を showModal() で開く)
 *
 * - open / onClose で開閉を制御する。ブラウザ上で動くため、アプリでは island (app/islands/) から使う
 * - showModal() により、開いている間は後ろのページが操作できなくなり (inert)、フォーカスはモーダル内に閉じ込められる。
 *   閉じるとフォーカスは開く前の要素に戻る
 * - 最初にフォーカスする要素には autoFocus を付ける (付けなければ最初のフォーカスできる要素)
 * - Esc・背景のクリック・閉じるボタンで onClose を呼ぶ
 */
export const Modal = ({
  id,
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size,
  closeOnBackdrop = true,
  closeButton = true,
  locked = false,
}: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  // NOTE: 背景を押したかどうか。モーダル内で押して背景の上で離した (文字の選択をはみ出させた等) ときは閉じない
  const pressedOnBackdrop = useRef(false);

  // NOTE: 中身は showModal() で dialog を開いてから描画する。React の autoFocus は属性を出さずに描画時に focus() を呼ぶため、
  //       閉じている dialog の中に描画すると focus() が効かず、showModal() が最初の要素 (閉じるボタン) にフォーカスしてしまう
  const [shown, setShown] = useState(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      setShown(false);
      return;
    }
    if (dialog.open) return;
    const show = () => {
      dialog.showModal();
      setShown(true);
    };
    // NOTE: 描画直後でまだ document に追加されていないと showModal() が失敗するため、追加を待つ
    //       待っている間に open が変わったら、予約した showModal() は取り消す (cleanup)
    if (dialog.isConnected) {
      show();
    } else {
      const frame = requestAnimationFrame(() => {
        if (dialog.isConnected && !dialog.open) show();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open]);

  // NOTE: autoFocus の要素がなかったときは、showModal() と同じく最初のフォーカスできる要素にフォーカスする
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (
      !shown ||
      !dialog ||
      (dialog.contains(document.activeElement) && document.activeElement !== dialog)
    )
      return;
    dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  }, [shown]);

  const requestClose = () => {
    if (!locked) onClose();
  };

  // NOTE: Esc は dialog を直接閉じるため止め、open の状態 (onClose) に任せる
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    requestClose();
  };

  // NOTE: Esc の連打などで cancel を止められずに dialog が閉じた場合も、open の状態を合わせる
  const onNativeClose = () => {
    if (open) onClose();
  };

  const onPointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedOnBackdrop.current = event.target === ref.current;
  };

  // NOTE: 押した位置と離した位置がどちらも背景 (= panel の外の dialog 自身) のときだけ閉じる
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    const pressed = pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (closeOnBackdrop && pressed && event.target === ref.current) requestClose();
  };

  const titleId = `${id}-title`;
  const descriptionId = description ? `${id}-description` : undefined;

  return (
    <dialog
      ref={ref}
      id={id}
      data-modal=""
      className={styles.dialog({ size })}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={onCancel}
      onClose={onNativeClose}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      {open && shown ? (
        <div className={styles.panel}>
          <div className={styles.header}>
            <div>
              <h2 className={styles.title} id={titleId}>
                {title}
              </h2>
              {description ? (
                <p className={styles.description} id={descriptionId}>
                  {description}
                </p>
              ) : null}
            </div>
            {closeButton ? (
              <button
                type="button"
                className={styles.close}
                aria-label="閉じる"
                onClick={requestClose}
                disabled={locked}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M4 4l8 8M12 4l-8 8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            ) : null}
          </div>
          {children ? <div className={styles.body}>{children}</div> : <div />}
          {footer ? <div className={styles.footer}>{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
};
