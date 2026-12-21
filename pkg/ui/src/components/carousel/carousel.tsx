import type { CSSProperties, ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { moveBy, offsetsFor, shortestDelta } from "./carousel-position";
import * as styles from "./carousel.css";

export type CarouselProps = {
  /** カルーセル全体の名前 (読み上げ用。例: 最新のブログ) */
  label: string;
  /** 並べる要素 (ImageCard など)。0 件のときは何も描画しないため、空のときの表示は使う側で決める */
  items: readonly ReactNode[];
  /** 自動で次の要素へ移る間隔 (ミリ秒、既定: 5000)。0 で自動で送らない */
  interval?: number;
  /**
   * 中央の要素の最大幅: sm (32rem) / md (40rem、既定) / lg (48rem)。
   * 全体は親の幅いっぱい (中央の要素の 2.5 倍まで) に広がり、残りの左右に前後の要素を見せる。親が狭いときは中央の要素も縮む
   */
  size?: "sm" | "md" | "lg";
  className?: string;
};

type State = {
  current: number;
  /** 各要素の位置 (中央が 0、左が負・右が正) */
  offsets: number[];
  /** 動かさずに置き直す要素 (反対側へ回り込む要素) */
  instant: boolean[];
  /** 回り込む要素を置き直したあとに動かす先の位置 */
  pending?: number[];
};

const initialState = (count: number): State => ({
  current: 0,
  // NOTE: 要素数が偶数のときに余る位置は右に置く (2 件なら、もう 1 件を右の端に見せる)
  offsets: offsetsFor(0, count, -1),
  instant: Array.from({ length: count }, () => false),
});

const ChevronIcon = ({ direction }: { direction: "left" | "right" }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path
      d={direction === "left" ? "M12.5 4.5L7 10l5.5 5.5" : "M7.5 4.5L13 10l-5.5 5.5"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * カルーセル (要素を 1 件ずつ表示し、左右に前後の要素を見せる。前後の要素は親の幅に応じて大きく見え、外側の端を透明にする)
 *
 * - 矢印・下部のインジケーター (ドット) で移る。最後の次は最初へ、最初の前は最後へ戻る (ループ)
 * - interval (既定 5 秒) ごとに自動で次へ移る。マウスを乗せている間・キーボードでフォーカスしている間・画面外にある間は止め、
 *   矢印やインジケーターを操作したらそこから数え直す
 * - prefers-reduced-motion: reduce のときは自動で送らず、移るときのアニメーションも省く
 * - 要素が 1 件のときは矢印・インジケーターを出さず、自動で送らない
 * - 状態を持つため、web では island (`with { island: "load" }`) から使う。island の props にはシリアライズできる値だけを渡すため、
 *   表示するデータを受け取って items を組み立てるコンポーネントを island にし、その中で使う
 */
export const Carousel = ({ label, items, interval = 5000, size, className }: CarouselProps) => {
  const count = items.length;
  const [state, setState] = useState(() => initialState(count));
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  // NOTE: 操作したら自動で送るまでの時間を数え直すため、操作のたびに増やしてタイマーを掛け直す
  const [restartKey, setRestartKey] = useState(0);

  // NOTE: 要素数が変わったら最初の要素に戻す (描画中に state を直す。effect で直すと、古い位置で一度描画してしまう)
  const [prevCount, setPrevCount] = useState(count);
  if (prevCount !== count) {
    setPrevCount(count);
    setState(initialState(count));
  }
  const current = state.offsets.length === count ? state : initialState(count);

  const move = (delta: number) => {
    setState((prev) => {
      const base = prev.offsets.length === count ? prev : initialState(count);
      if (delta === 0 || count < 2) return base;
      const target = (((base.current + delta) % count) + count) % count;
      const { offsets, wrapFrom } = moveBy(base.offsets, delta);
      const wraps = wrapFrom.some((from) => from !== undefined);
      if (!wraps || reducedMotion) {
        return { current: target, offsets, instant: offsets.map(() => false) };
      }
      // NOTE: 回り込む要素は、まず移る向きの先へ動かさずに置き直し、次の描画でほかの要素と一緒に動かす
      return {
        current: target,
        offsets: offsets.map((offset, i) => wrapFrom[i] ?? offset),
        instant: wrapFrom.map((from) => from !== undefined),
        pending: offsets,
      };
    });
  };

  useLayoutEffect(() => {
    if (!state.pending) return;
    // NOTE: 置き直した位置をスタイルに反映させてから (レイアウトを読み出して確定させる)、動かす先の位置にする。
    //       layout effect の中の setState は描画 (paint) の前に反映されるが、置き直した位置は確定しているため、そこから動く
    void trackRef.current?.offsetWidth;
    setState((prev) =>
      prev.pending
        ? {
            ...prev,
            offsets: prev.pending,
            instant: prev.instant.map(() => false),
            pending: undefined,
          }
        : prev,
    );
  }, [state.pending]);

  /** 矢印・インジケーターでの操作。自動で送るまでの時間を数え直す */
  const operate = (delta: number) => {
    move(delta);
    setRestartKey((key) => key + 1);
  };

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // NOTE: 画面外にある間・タブが裏にある間は自動で送らない
  const hasItems = count > 0;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let intersecting = true;
    const update = () => setVisible(intersecting && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry?.isIntersecting ?? true;
      update();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
    // NOTE: 0 件の間は何も描画しない (root がない) ため、要素が入って root が描画されたときに監視し直す
  }, [hasItems]);

  const autoplay = count > 1 && interval > 0 && !reducedMotion;
  const running = autoplay && !hovered && !focused && visible;

  // NOTE: 移るたび (current が変わるたび)・操作のたびにタイマーを掛け直し、そこから interval を数える
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => move(1), interval);
    return () => clearTimeout(timer);
  }, [running, current.current, restartKey, interval, count]);

  if (count === 0) return null;

  return (
    <section
      ref={rootRef}
      className={[styles.root({ size }), className].filter(Boolean).join(" ")}
      aria-roledescription="carousel"
      aria-label={label}
      // NOTE: タッチ操作ではタップ後も「乗せている」扱いが続くため、マウスのときだけ止める
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
      // NOTE: React の onFocus / onBlur は focusin / focusout と同じく子要素のフォーカスでも発火する。
      //       キーボードでのフォーカス (:focus-visible) の間だけ止める。クリックでボタンにフォーカスが残っても止めたままにしない
      onFocus={(event) => {
        setFocused(event.target.matches(":focus-visible"));
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
      }}
    >
      <div className={styles.viewport}>
        {/* NOTE: 自動で送っている間は読み上げない。止まっている間 (操作中) は移った先の要素を読み上げる */}
        <div ref={trackRef} className={styles.track} aria-live={running ? "off" : "polite"}>
          {items.map((item, i) => {
            const offset = current.offsets[i] ?? 0;
            const isCurrent = i === current.current;
            return (
              <div
                key={i}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${count}`}
                className={styles.slide}
                style={{ [styles.offsetProperty]: String(offset) } as CSSProperties}
                data-current={isCurrent ? "" : undefined}
                // NOTE: 大きく表示するのは位置が 0 の要素。現在の要素かどうかでは切り替えない (回り込んで入ってくる要素が中央に飛ばないように)
                data-center={offset === 0 ? "" : undefined}
                data-instant={current.instant[i] ? "" : undefined}
                data-far={Math.abs(offset) >= 2 ? "" : undefined}
                // NOTE: 中央以外の要素はリンク等をフォーカス・クリックできないようにし、読み上げからも外す
                inert={!isCurrent}
              >
                {item}
              </div>
            );
          })}
        </div>
        {count > 1 ? (
          <>
            <button
              type="button"
              className={[styles.arrow, styles.prev].join(" ")}
              aria-label="前へ"
              onClick={() => operate(-1)}
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              className={[styles.arrow, styles.next].join(" ")}
              aria-label="次へ"
              onClick={() => operate(1)}
            >
              <ChevronIcon direction="right" />
            </button>
          </>
        ) : null}
      </div>
      {count > 1 ? (
        <div className={styles.indicators} role="group" aria-label="表示する要素">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              className={styles.dot}
              aria-label={`${i + 1} 件目を表示`}
              aria-current={i === current.current ? "true" : undefined}
              onClick={() => operate(shortestDelta(current.current, i, count))}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
};
