import { useEffect, useRef } from "react";
import * as styles from "../../../styles/drift-background.css";
import type { DriftDirection, DriftPattern } from "./run";

export type DriftBackgroundProps = {
  /** 走行パターン。省略すると走行ごとに抽選する (Storybook での確認用) */
  pattern?: DriftPattern;
  /** 進む向き (1: 左から右 / -1: 右から左)。省略すると走行ごとに抽選する (Storybook での確認用) */
  direction?: DriftDirection;
};

/**
 * 線画の車がドリフトしながら左右に横切る背景 (装飾)
 *
 * - 親要素 (position: relative) いっぱいに、背景が透明な canvas を重ねる
 * - three.js は容量が大きいため、表示してから読み込む
 * - 画面外にあるとき・タブが非表示のときは描画を止める
 * - 読み込み前・WebGL が使えない環境・prefers-reduced-motion: reduce では何も表示しない (親要素の背景がそのまま見える)
 *
 * NOTE: Home のページから island (`with { island: "load" }`) として使う
 */
export default function DriftBackground({ pattern, direction }: DriftBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let unmount: (() => void) | undefined;

    const sync = () => {
      unmount?.();
      unmount = reducedMotion.matches ? undefined : mountScene(container, { pattern, direction });
    };
    sync();
    reducedMotion.addEventListener("change", sync);
    return () => {
      reducedMotion.removeEventListener("change", sync);
      unmount?.();
    };
  }, [pattern, direction]);

  return <div ref={containerRef} className={styles.root} aria-hidden="true" />;
}

/** canvas を作って描画を始める。戻り値の関数で描画を止めて canvas を取り除く */
const mountScene = (container: HTMLElement, fixed: DriftBackgroundProps) => {
  let disposed = false;
  let cleanup: (() => void) | undefined;

  const load = async () => {
    // NOTE: サーバーでは動かないため、Worker のバンドルに three.js を含めない
    if (import.meta.env.SSR) return;
    const { DriftScene } = await import("./scene/drift-scene");
    if (disposed) return;

    // NOTE: 一度破棄した canvas では描画を再開できないため、React では描画せず毎回作り直す
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    const scene = new DriftScene(canvas, { fixed });
    container.appendChild(canvas);

    let onScreen = false;
    const sync = () => {
      if (onScreen && !document.hidden) scene.start();
      else scene.stop();
    };
    const resizeObserver = new ResizeObserver(() =>
      scene.resize(container.clientWidth, container.clientHeight),
    );
    const visibilityObserver = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1)?.isIntersecting ?? false;
      sync();
    });
    resizeObserver.observe(container);
    visibilityObserver.observe(container);
    document.addEventListener("visibilitychange", sync);

    cleanup = () => {
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      scene.dispose();
      canvas.remove();
    };
  };

  load().catch((error: unknown) => {
    // NOTE: 装飾のため、読み込みの失敗・WebGL が使えない環境では背景だけを表示する
    console.warn("ドリフトの背景を表示できませんでした", error);
  });

  return () => {
    disposed = true;
    cleanup?.();
  };
};
