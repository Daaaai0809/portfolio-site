import { useEffect } from "react";
import { isSiteMenuOpen } from "../../../lib/site-menu";
import { decideHomeScroll, keyToDirection, type ScrollDirection, swipeDirection } from "./scroll";

export type HomeScrollProps = {
  /** プロフィールセクションの id */
  profileId: string;
  /** プロフィールの次のセクション (About) の id */
  nextId: string;
};

/** 自動スクロールの後、慣性のホイール・スワイプの入力を無視する時間 (ms) */
const COOLDOWN_MS = 500;
/** スムーズスクロールが終わらなかったときに入力の無視をやめるまでの時間 (ms) */
const MAX_SCROLL_MS = 1500;

/** キー入力をそのまま渡す要素 (入力欄・ボタン・リンク等。Space などを要素自身が使う) */
const isInteractive = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.closest("input, textarea, select, button, a, [role]") !== null);

/**
 * Home のプロフィール ⇄ 次のセクション (About) の自動スクロール (画面には何も表示しない)
 *
 * - プロフィールの下端が画面に入っているときの下方向の入力 (ホイール・タッチ・キーボード) で、次のセクションの最上部までスクロールする
 * - 次のセクションの最上部にいるときの上方向の入力で、プロフィールの最後の 1 画面 (画面に収まるならプロフィールの最上部) までスクロールする
 * - プロフィールが画面より高いときは、プロフィールの下端が画面に入るまで通常どおりスクロールする
 * - それ以外の位置では何もしない (通常どおりスクロールする)
 * - prefers-reduced-motion: reduce のときはスムーズスクロールせずに即時に移動する
 *
 * NOTE: window のイベントを扱うため、Home のページ (island のページ) から island (`with { island: "load" }`) として使う
 */
export default function HomeScroll({ profileId, nextId }: HomeScrollProps) {
  useEffect(() => {
    const profile = document.getElementById(profileId);
    const next = document.getElementById(nextId);
    if (!profile || !next) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    /** この時刻までは自動スクロール中 (またはその直後) として、入力を止める */
    let lockedUntil = 0;
    /** 今のスワイプの開始位置。通常のスクロールとして扱うと決めたスワイプでは undefined */
    let touchStart: { x: number; y: number } | undefined;
    /** 今のスワイプで自動スクロールした (指を離すまで、残りの移動を止める) */
    let swipeHandled = false;

    const layout = () => {
      const profileRect = profile.getBoundingClientRect();
      return {
        scrollY: window.scrollY,
        viewportHeight: window.innerHeight,
        profileTop: profileRect.top + window.scrollY,
        profileBottom: profileRect.bottom + window.scrollY,
        nextTop: next.getBoundingClientRect().top + window.scrollY,
      };
    };
    const locked = () => performance.now() < lockedUntil;

    const onScrollEnd = () => {
      // NOTE: スクロールが終わったら、慣性の入力を少しだけ止めてから解除する
      lockedUntil = performance.now() + COOLDOWN_MS;
    };

    const scrollTo = (top: number) => {
      const instant = reducedMotion.matches;
      window.scrollTo({ top, behavior: instant ? "instant" : "smooth" });
      if (instant) {
        lockedUntil = performance.now() + COOLDOWN_MS;
        return;
      }
      lockedUntil = performance.now() + MAX_SCROLL_MS;
      window.addEventListener("scrollend", onScrollEnd, { once: true });
    };

    /** 入力の向きに応じて自動スクロールする。既定のスクロールを止めるべきときは true */
    const handle = (direction: ScrollDirection): boolean => {
      // NOTE: モバイル版のメニューを開いている間は、背面のページを動かさない
      if (isSiteMenuOpen()) return false;
      if (locked()) return true;
      const top = decideHomeScroll(layout(), direction);
      if (top === undefined) return false;
      scrollTo(top);
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      // NOTE: ピンチ (ctrlKey) と横方向のスクロールは対象外
      if (event.ctrlKey || event.deltaY === 0) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (handle(event.deltaY > 0 ? "down" : "up")) event.preventDefault();
    };

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches.length === 1 ? event.touches[0] : undefined;
      touchStart = touch ? { x: touch.clientX, y: touch.clientY } : undefined;
      swipeHandled = false;
    };

    const onTouchMove = (event: TouchEvent) => {
      // NOTE: 自動スクロールを始めたスワイプは、指を離すまで残りの移動でスクロールさせない
      //       (アニメーション中・直後に既定のスクロールが混ざり、次のセクションの最上部からずれるのを防ぐ)
      if (swipeHandled) {
        if (event.cancelable) event.preventDefault();
        return;
      }
      if (touchStart === undefined) return;
      // NOTE: ブラウザのスクロールが既に始まったスワイプ (touchmove を止められない) からは自動スクロールを始めない
      //       (止められない既定のスクロールがアニメーションと混ざり、行き先からずれるため)
      if (!event.cancelable) {
        touchStart = undefined;
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      const direction = swipeDirection(touchStart, { x: touch.clientX, y: touch.clientY });
      if (direction === undefined) return;
      if (direction !== "horizontal" && handle(direction)) {
        event.preventDefault();
        swipeHandled = true;
        return;
      }
      // NOTE: 自動スクロールしないと決めたスワイプは、指を離すまで通常のスクロールとして扱う
      //       (途中で次のセクションの最上部を通っても、止められないスクロールの最中に自動スクロールを始めない)
      touchStart = undefined;
    };

    const onTouchEnd = () => {
      touchStart = undefined;
      swipeHandled = false;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isInteractive(event.target)) return;
      const direction = keyToDirection(event.key, event);
      if (direction && handle(direction)) event.preventDefault();
    };

    // NOTE: 自動スクロールするときに既定のスクロールを止めるため、passive: false で登録する
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scrollend", onScrollEnd);
    };
  }, [profileId, nextId]);

  return null;
}
