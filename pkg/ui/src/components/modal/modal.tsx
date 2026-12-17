import type { Child } from "hono/jsx";
import { useEffect, useRef } from "hono/jsx";
import * as styles from "./modal.css";

export type ModalProps = {
  /** dialog の id。タイトル・説明の id (aria-labelledby / aria-describedby) はこれを元に決める */
  id: string;
  open: boolean;
  /** Esc・背景のクリック・閉じるボタンで呼ばれる。open を false にする */
  onClose: () => void;
  title: Child;
  /** タイトルの下の説明 (aria-describedby) */
  description?: Child;
  children?: Child;
  /** 下部のボタン等 */
  footer?: Child;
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
 * - 最初にフォーカスする要素には autofocus を付ける (付けなければ最初のフォーカスできる要素)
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

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // NOTE: 描画直後でまだ document に追加されていないと showModal() が失敗するため、追加を待つ
      //       待っている間に open が変わったら、予約した showModal() は取り消す (cleanup)
      if (dialog.isConnected) {
        dialog.showModal();
      } else {
        const frame = requestAnimationFrame(() => {
          if (dialog.isConnected && !dialog.open) dialog.showModal();
        });
        return () => cancelAnimationFrame(frame);
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const requestClose = () => {
    if (!locked) onClose();
  };

  // NOTE: Esc は dialog を直接閉じるため止め、open の状態 (onClose) に任せる
  const onCancel = (event: Event) => {
    event.preventDefault();
    requestClose();
  };

  // NOTE: Esc の連打などで cancel を止められずに dialog が閉じた場合も、open の状態を合わせる
  const onNativeClose = () => {
    if (open) onClose();
  };

  const onPointerDown = (event: PointerEvent) => {
    pressedOnBackdrop.current = event.target === ref.current;
  };

  // NOTE: 押した位置と離した位置がどちらも背景 (= panel の外の dialog 自身) のときだけ閉じる
  const onClick = (event: MouseEvent) => {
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
      class={styles.dialog({ size })}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={onCancel}
      onClose={onNativeClose}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      {open ? (
        <div class={styles.panel}>
          <div class={styles.header}>
            <div>
              <h2 class={styles.title} id={titleId}>
                {title}
              </h2>
              {description ? (
                <p class={styles.description} id={descriptionId}>
                  {description}
                </p>
              ) : null}
            </div>
            {closeButton ? (
              <button
                type="button"
                class={styles.close}
                aria-label="閉じる"
                onClick={requestClose}
                disabled={locked}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M4 4l8 8M12 4l-8 8"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                </svg>
              </button>
            ) : null}
          </div>
          {children ? <div class={styles.body}>{children}</div> : <div />}
          {footer ? <div class={styles.footer}>{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
};
