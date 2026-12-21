import type {
  CSSProperties,
  ComponentProps,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  SyntheticEvent,
  ToggleEvent,
} from "react";
import { useEffect, useRef } from "react";
import { followAnchor } from "../../lib/anchor-fallback";
import { Button, type ButtonProps } from "../button";
import * as styles from "./menu.css";

const ITEM_SELECTOR = "[role='menuitem']:not([aria-disabled='true'])";

export type MenuProps = {
  /** メニュー (popover) の id。ボタンの id・anchor の名前はこれを元に決める */
  id: string;
  /** ボタンの文字。iconOnly のときは読み上げ用の名前 (aria-label) になる */
  label: string;
  /** ボタンを「⋯」のアイコンだけにする (一覧の行末など) */
  iconOnly?: boolean;
  /** ボタンの種類 (既定: secondary。iconOnly のときは ghost) */
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  /** メニューをボタンの左端 (start、既定) と右端 (end) のどちらに揃えるか */
  align?: "start" | "end";
  /** MenuItem / MenuSeparator */
  children: ReactNode;
};

/**
 * プルダウン (ボタンから開くアクションメニュー)
 *
 * - 開閉は Popover API (popovertarget) で行い、Esc・外側のクリックで閉じる。位置は anchor positioning でボタンに揃える
 * - 開くと最初の項目にフォーカスし、↑↓ / Home / End で項目を移動する。ボタンで ↓ / ↑ を押しても開く。
 *   Tab・項目の選択・Esc で閉じ、フォーカスはボタンに戻る
 * - キーボード操作・位置の補正はブラウザ上で動くため、アプリでは island (app/islands/) から使う
 */
export const Menu = ({
  id,
  label,
  iconOnly = false,
  variant,
  size,
  align = "start",
  children,
}: MenuProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  // NOTE: ボタンで ↑ を押して開いたときは最後の項目にフォーカスする
  const focusLast = useRef(false);
  // NOTE: anchor positioning に対応していないブラウザで、開いている間の位置の追従を止める関数
  const stopFollowing = useRef<(() => void) | undefined>(undefined);

  // NOTE: 開いたまま外された (アンマウント) ときは toggle が発火しないため、ここでも追従を止める
  useEffect(() => () => stopFollowing.current?.(), []);

  const triggerId = `${id}-trigger`;
  const anchorName = `--${id.replace(/[^a-zA-Z0-9_-]/g, "-")}-anchor`;

  const trigger = () => document.getElementById(triggerId);
  const items = () =>
    Array.from(panelRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);

  const focusItem = (index: number) => {
    const list = items();
    if (list.length === 0) return;
    list[(index + list.length) % list.length]?.focus();
  };

  const onToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    const isOpen = event.newState === "open";
    // NOTE: aria-expanded は状態 (useState) で持たずに直接書き換える (開閉のたびにメニュー全体を再描画しない)
    trigger()?.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen) {
      // NOTE: anchor positioning がないときは位置を計算し、開いている間のスクロール・リサイズでボタンに追従させる
      const anchor = trigger();
      if (anchor) {
        stopFollowing.current = followAnchor(
          anchor,
          panel,
          align === "end" ? "bottom-end" : "bottom-start",
        );
      }
      const last = focusLast.current;
      focusLast.current = false;
      requestAnimationFrame(() => focusItem(last ? -1 : 0));
    } else {
      stopFollowing.current?.();
      stopFollowing.current = undefined;
      if (panel.contains(document.activeElement) || document.activeElement === document.body) {
        trigger()?.focus();
      }
    }
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const current = list.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusItem(current + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        focusItem(current - 1);
        break;
      case "Home":
        event.preventDefault();
        focusItem(0);
        break;
      case "End":
        event.preventDefault();
        focusItem(-1);
        break;
      case " ": {
        // NOTE: リンクの項目は Space で選べない (ページがスクロールする) ため、クリックとして扱う。ボタンの項目はブラウザの標準の動作
        const active = document.activeElement;
        if (active instanceof HTMLAnchorElement && list.includes(active)) {
          event.preventDefault();
          active.click();
        }
        break;
      }
      case "Tab":
        // NOTE: メニュー内では Tab で移動せず、閉じてボタンに戻る
        event.preventDefault();
        panelRef.current?.hidePopover();
        break;
    }
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    focusLast.current = event.key === "ArrowUp";
    panelRef.current?.showPopover();
  };

  return (
    <>
      <Button
        id={triggerId}
        variant={variant ?? (iconOnly ? "ghost" : "secondary")}
        size={size}
        popoverTarget={id}
        aria-haspopup="menu"
        aria-expanded="false"
        aria-controls={id}
        aria-label={iconOnly ? label : undefined}
        // NOTE: anchor positioning のプロパティは React の CSSProperties の型にないため、型を合わせる
        style={{ anchorName } as CSSProperties}
        onKeyDown={onTriggerKeyDown}
      >
        {iconOnly ? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <circle cx="3" cy="8" r="1.5" />
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="13" cy="8" r="1.5" />
          </svg>
        ) : (
          <>
            {label}
            <svg
              className={styles.triggerChevron}
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}
      </Button>
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="menu"
        aria-labelledby={triggerId}
        className={styles.panel({ align })}
        style={{ positionAnchor: anchorName } as CSSProperties}
        onToggle={onToggle}
        onKeyDown={onPanelKeyDown}
      >
        {children}
      </div>
    </>
  );
};

type MenuItemCommon = {
  children: ReactNode;
  /** danger: 削除など取り消せない操作 */
  tone?: "default" | "danger";
  disabled?: boolean;
};

export type MenuItemProps = MenuItemCommon &
  (
    | {
        /** 選んだときの処理。メニューは閉じる */
        onSelect: () => void;
        href?: undefined;
      }
    | ({
        /** リンクの項目にする */
        href: string;
        onSelect?: undefined;
      } & Omit<ComponentProps<"a">, "href" | "children" | "className" | "role">)
  );

/** メニューの項目 (ボタン、または href を渡すとリンク) */
export const MenuItem = (props: MenuItemProps) => {
  const { children, tone, disabled } = props;
  const className = styles.item({ tone });

  const closeMenu = (event: SyntheticEvent<HTMLElement>) =>
    (event.currentTarget as HTMLElement).closest<HTMLElement>("[popover]")?.hidePopover();

  if (props.href !== undefined) {
    const { href, tone: _tone, disabled: _disabled, onSelect: _onSelect, onClick, ...rest } = props;
    return (
      <a
        {...rest}
        // NOTE: 無効なときは渡されたハンドラーも呼ばない。それ以外はハンドラーを呼んでからメニューを閉じる (遷移はそのまま行う)
        onClick={(event: MouseEvent<HTMLAnchorElement>) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
          closeMenu(event);
        }}
        role="menuitem"
        tabIndex={-1}
        className={className}
        href={disabled ? undefined : href}
        aria-disabled={disabled ? "true" : undefined}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={className}
      aria-disabled={disabled ? "true" : undefined}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        if (disabled) return;
        closeMenu(event);
        props.onSelect();
      }}
    >
      {children}
    </button>
  );
};

/** メニューの区切り線 */
export const MenuSeparator = () => <div role="separator" className={styles.separator} />;
