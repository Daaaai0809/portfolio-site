import { useEffect } from "react";

export const LEAVE_MESSAGE = "保存していない変更があります。このページを離れますか？";

/** 同じタブで別のページに移るリンクのクリックか (新しいタブ・ダウンロード・ページ内リンクは除く) */
const isLeavingClick = (event: MouseEvent): HTMLAnchorElement | null => {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.hasAttribute("download")) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  const next = new URL(anchor.href, window.location.href);
  const current = new URL(window.location.href);
  if (
    next.origin === current.origin &&
    next.pathname === current.pathname &&
    next.search === current.search
  ) {
    return null;
  }
  return anchor;
};

/** Navigation API の navigate イベントのうち、使う部分 (lib.dom に型がない環境があるため自前で持つ) */
type NavigateEventLike = Event & { navigationType?: string; cancelable: boolean };
type NavigationLike = EventTarget;

/**
 * 保存していない変更があるとき、ページを離れる前に確認する
 *
 * - 再読み込み・タブを閉じる: beforeunload (文言はブラウザが決める)
 * - リンク (Void の Link を含む): クリックを capture で受け、取り消したらリンクの処理 (Void の遷移) を止める
 *   NOTE: Void の Link は defaultPrevented のクリックを遷移させない
 * - ブラウザの戻る・進む: Navigation API の navigate (popstate より前に発火する) で確認し、取り消したら止める
 *   NOTE: Void は popstate を受けた時点で遷移を始めるため、popstate では止められない。
 *         Navigation API がないブラウザ、またはブラウザが取り消せないとした戻る・進む (cancelable でない) は確認できない
 */
export const useLeaveGuard = (dirty: boolean, message = LEAVE_MESSAGE) => {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      if (!isLeavingClick(event) || window.confirm(message)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const onNavigate = (event: Event) => {
      const navigate = event as NavigateEventLike;
      // NOTE: リンク・Void の遷移 (push / replace) はクリックの確認か、エディタ自身の遷移 (作成後の移動) のため、戻る・進むだけを確認する
      if (navigate.navigationType !== "traverse" || !navigate.cancelable) return;
      if (!window.confirm(message)) event.preventDefault();
    };
    const navigation = (window as Window & { navigation?: NavigationLike }).navigation;

    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [dirty, message]);
};
