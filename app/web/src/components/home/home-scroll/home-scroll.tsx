import { useEffect } from "react";
import { decideHomeScroll, keyToDirection, type ScrollDirection } from "./scroll";

export type HomeScrollProps = {
  /** プロフィールセクションの id */
  profileId: string;
  /** 経歴セクションの id */
  careerId: string;
};

/** 自動スクロールの後、慣性のホイール・スワイプの入力を無視する時間 (ms) */
const COOLDOWN_MS = 500;
/** スムーズスクロールが終わらなかったときに入力の無視をやめるまでの時間 (ms) */
const MAX_SCROLL_MS = 1500;
/** スワイプとみなす移動量 (px) */
const SWIPE_THRESHOLD = 10;

/** キー入力をそのまま渡す要素 (入力欄・ボタン・リンク等。Space などを要素自身が使う) */
const isInteractive = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.closest("input, textarea, select, button, a, [role]") !== null);

/**
 * Home のプロフィール ⇄ 経歴の自動スクロール (画面には何も表示しない)
 *
 * - プロフィールが表示されているときの下方向の入力 (ホイール・タッチ・キーボード) で、経歴の最上部までスクロールする
 * - 経歴の最上部にいるときの上方向の入力で、プロフィールの最上部までスクロールする
 * - それ以外の位置では何もしない (通常どおりスクロールする)
 * - prefers-reduced-motion: reduce のときはスムーズスクロールせずに即時に移動する
 *
 * NOTE: window のイベントを扱うため、Home のページ (island のページ) から island (`with { island: "load" }`) として使う
 */
export default function HomeScroll({ profileId, careerId }: HomeScrollProps) {
  useEffect(() => {
    const profile = document.getElementById(profileId);
    const career = document.getElementById(careerId);
    if (!profile || !career) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    /** この時刻までは自動スクロール中 (またはその直後) として、入力を止める */
    let lockedUntil = 0;
    let touchStartY: number | undefined;
    /** 今のスワイプで自動スクロールした (指を離すまで、残りの移動を止める) */
    let swipeHandled = false;

    const careerTop = () => career.getBoundingClientRect().top + window.scrollY;
    const profileTop = () => profile.getBoundingClientRect().top + window.scrollY;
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
      if (locked()) return true;
      const target = decideHomeScroll(window.scrollY, careerTop(), direction);
      if (!target) return false;
      scrollTo(target === "career" ? careerTop() : profileTop());
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      // NOTE: ピンチ (ctrlKey) と横方向のスクロールは対象外
      if (event.ctrlKey || event.deltaY === 0) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (handle(event.deltaY > 0 ? "down" : "up")) event.preventDefault();
    };

    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches.length === 1 ? event.touches[0]?.clientY : undefined;
      swipeHandled = false;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (touchStartY === undefined) return;
      // NOTE: 自動スクロールを始めたスワイプは、指を離すまで残りの移動でスクロールさせない
      //       (アニメーション中・直後に既定のスクロールが混ざり、経歴の最上部からずれるのを防ぐ)
      if (swipeHandled) {
        event.preventDefault();
        return;
      }
      const current = event.touches[0]?.clientY;
      if (current === undefined) return;
      const delta = touchStartY - current;
      if (Math.abs(delta) < SWIPE_THRESHOLD) return;
      // NOTE: 指を上に動かす (delta > 0) と下方向のスクロール
      if (handle(delta > 0 ? "down" : "up")) {
        event.preventDefault();
        swipeHandled = true;
      }
    };

    const onTouchEnd = () => {
      touchStartY = undefined;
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
  }, [profileId, careerId]);

  return null;
}
