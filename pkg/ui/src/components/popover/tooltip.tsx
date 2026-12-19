import type { FocusEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { cloneElement, isValidElement, useEffect, useId, useRef } from "react";
import * as styles from "./tooltip.css";

export type TooltipProps = {
  /** 吹き出しに出す短い説明 */
  content: ReactNode;
  /** ボタンの上 (top、既定) と下 (bottom) のどちらに出すか */
  placement?: "top" | "bottom";
  /** 説明を付ける要素 (フォーカスできる要素 1 つ。ボタン・リンク等) */
  children: ReactNode;
};

/**
 * ツールチップ (マウスを乗せる・キーボードでフォーカスすると出る短い説明)
 *
 * - 表示は CSS (:hover / :focus-visible) で行うため JS なしでも出る。吹き出しの上にマウスを移しても消えない
 * - 説明は aria-describedby で子の要素に関連付ける (ボタンの名前ではなく補足として読まれる)。
 *   アイコンだけのボタンの名前は aria-label で付けること
 * - Esc で消せる (WCAG 1.4.13)。この処理はブラウザ上で動くため、アプリでは island から使うとよい
 * - 吹き出しは position: absolute のため、overflow: hidden の親の中では切れることがある
 */
export const Tooltip = ({ content, placement, children }: TooltipProps) => {
  const id = useId();
  const tipId = `${id}-tooltip`;
  const rootRef = useRef<HTMLSpanElement>(null);
  const removeKeyListener = useRef<(() => void) | undefined>(undefined);
  // NOTE: マウスが乗っているか・フォーカスが中にあるかを別々に持ち、両方が終わったときだけ Esc で消した状態を解除する
  const hovered = useRef(false);
  const focused = useRef(false);

  const stopKeyListener = () => {
    removeKeyListener.current?.();
    removeKeyListener.current = undefined;
  };

  // NOTE: マウスを乗せたまま外された (アンマウント) ときは mouseleave が発火しないため、ここでも document のリスナーを外す
  useEffect(() => stopKeyListener, []);

  const dismiss = () => rootRef.current?.setAttribute("data-dismissed", "");
  const resetIfInactive = () => {
    if (!hovered.current && !focused.current) rootRef.current?.removeAttribute("data-dismissed");
  };

  // NOTE: マウスを乗せているだけ (フォーカスは別の場所) でも Esc で消せるよう、乗せている間だけ document で受ける
  const onMouseEnter = () => {
    hovered.current = true;
    if (removeKeyListener.current) return;
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onDocumentKeyDown);
    removeKeyListener.current = () => document.removeEventListener("keydown", onDocumentKeyDown);
  };

  const onMouseLeave = () => {
    hovered.current = false;
    stopKeyListener();
    resetIfInactive();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLSpanElement>) => {
    if (event.key === "Escape") dismiss();
  };

  const onFocusIn = () => {
    focused.current = true;
  };

  const onFocusOut = (event: FocusEvent<HTMLSpanElement>) => {
    if (rootRef.current?.contains(event.relatedTarget as Node | null)) return;
    focused.current = false;
    resetIfInactive();
  };

  const describedBy = isValidElement<{ "aria-describedby"?: string }>(children)
    ? [children.props["aria-describedby"], tipId].filter(Boolean).join(" ")
    : tipId;

  return (
    <span
      ref={rootRef}
      className={styles.root}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onKeyDown={onKeyDown}
      // NOTE: React の onFocus / onBlur は focusin / focusout と同じく子要素のフォーカスでも発火する
      onFocus={onFocusIn}
      onBlur={onFocusOut}
    >
      {isValidElement<{ "aria-describedby"?: string }>(children)
        ? cloneElement(children, { "aria-describedby": describedBy })
        : children}
      <span role="tooltip" id={tipId} className={styles.tip({ placement })}>
        {content}
      </span>
    </span>
  );
};
