import type { CSSProperties, ReactNode, ToggleEvent } from "react";
import { useEffect, useRef } from "react";
import { followAnchor } from "../../lib/anchor-fallback";
import { Button, type ButtonProps } from "../button";
import * as styles from "./popover.css";

type Placement = "bottom" | "top" | "left" | "right";

export type PopoverProps = {
  /** 吹き出し (popover) の id。ボタンの id・anchor の名前はこれを元に決める */
  id: string;
  /** ボタンの文字。trigger="info" のときは読み上げ用の名前 (aria-label) になる */
  label: string;
  /**
   * ボタンの見た目
   * - button (既定): Button (文字)
   * - info: 文中に置く小さな (i) のアイコン (補足情報向け)
   */
  trigger?: "button" | "info";
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  /** ボタンに対してどこに出すか (既定: bottom)。入りきらないときは反対側に出す */
  placement?: Placement;
  /** 吹き出しの見出し。読み上げでは吹き出しの名前になる (省略時はボタンの文字) */
  title?: ReactNode;
  children: ReactNode;
};

/**
 * ポップアップ (ボタンのクリックで開く吹き出し。補足情報など)
 *
 * - 開閉は Popover API (popovertarget) で行い、Esc・外側のクリックで閉じる。JS なしでも開閉できる
 * - 位置は anchor positioning でボタンに揃える。対応していないブラウザ・aria-expanded の更新・
 *   閉じたときにフォーカスをボタンに戻す処理はブラウザ上で動くため、アプリでは island から使うとよい
 * - 吹き出しは DOM 上でボタンの直後に置くため、Tab キーでボタンから中身 (リンク等) に移れる
 */
export const Popover = ({
  id,
  label,
  trigger = "button",
  variant,
  size,
  placement = "bottom",
  title,
  children,
}: PopoverProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const stopFollowing = useRef<(() => void) | undefined>(undefined);

  // NOTE: 開いたまま外された (アンマウント) ときは toggle が発火しないため、ここでも追従を止める
  useEffect(() => () => stopFollowing.current?.(), []);

  const triggerId = `${id}-trigger`;
  const titleId = `${id}-title`;
  const anchorName = `--${id.replace(/[^a-zA-Z0-9_-]/g, "-")}-anchor`;
  const getTrigger = () => document.getElementById(triggerId);

  const onToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    const isOpen = event.newState === "open";
    // NOTE: 開閉で再描画すると popover が閉じてしまうため、aria-expanded は状態で持たずに直接書き換える (Menu と同じ)
    getTrigger()?.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen) {
      const anchor = getTrigger();
      if (anchor) stopFollowing.current = followAnchor(anchor, panel, placement);
    } else {
      stopFollowing.current?.();
      stopFollowing.current = undefined;
      // NOTE: 中身にフォーカスがあったまま閉じた (Esc 等) ときは、ボタンに戻す
      if (panel.contains(document.activeElement)) getTrigger()?.focus();
    }
  };

  const triggerProps = {
    id: triggerId,
    popoverTarget: id,
    "aria-expanded": "false" as const,
    "aria-controls": id,
    // NOTE: anchor positioning のプロパティは React の CSSProperties の型にないため、型を合わせる
    style: { anchorName } as CSSProperties,
  };

  return (
    <>
      {trigger === "info" ? (
        <button {...triggerProps} type="button" className={styles.infoTrigger} aria-label={label}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M8 7.2v3.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="8" cy="5" r="0.9" fill="currentColor" />
          </svg>
        </button>
      ) : (
        <Button {...triggerProps} variant={variant ?? "secondary"} size={size}>
          {label}
        </Button>
      )}
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-labelledby={title ? titleId : triggerId}
        className={styles.panel({ placement })}
        style={{ positionAnchor: anchorName } as CSSProperties}
        onToggle={onToggle}
      >
        {title ? (
          <p className={styles.title} id={titleId}>
            {title}
          </p>
        ) : null}
        {children}
      </div>
    </>
  );
};
