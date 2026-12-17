import type { Child } from "hono/jsx";
import { useEffect, useRef, useSyncExternalStore } from "hono/jsx";
import { visuallyHidden } from "../../styles/utilities.css";
import * as styles from "./toast.css";
import {
  dismissToast,
  type Toast,
  toast as showToast,
  type ToastOptions,
  toastStore,
  type ToastTone,
} from "./toast-store";

/** 読み上げで種類を伝えるための文字 (アイコンの代わり) */
const toneLabel: Record<ToastTone, string> = {
  success: "完了",
  info: "お知らせ",
  caution: "注意",
  danger: "エラー",
};

const ToneIcon = ({ tone }: { tone: ToastTone }) => (
  <svg class={styles.icon({ tone })} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    {tone === "caution" ? (
      <path
        d="M10 3l7.5 13h-15L10 3zM10 8.5v3.5M10 14.3v.2"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    ) : (
      <>
        <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.6" />
        {tone === "success" ? (
          <path
            d="M6.5 10.2l2.4 2.4 4.6-4.8"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        ) : tone === "danger" ? (
          <path
            d="M7.5 7.5l5 5M12.5 7.5l-5 5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        ) : (
          <path
            d="M10 9v4.5M10 6.3v.2"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        )}
      </>
    )}
  </svg>
);

const ToastItem = ({ item }: { item: Toast }) => {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const remaining = useRef(item.duration);
  const startedAt = useRef(0);
  const hovered = useRef(false);
  const focused = useRef(false);

  const stop = () => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    remaining.current -= Date.now() - startedAt.current;
  };

  const start = () => {
    if (item.duration <= 0 || timer.current !== undefined) return;
    startedAt.current = Date.now();
    timer.current = setTimeout(() => dismissToast(item.id), Math.max(0, remaining.current));
  };

  // NOTE: 表示されたら自動で消えるまでの時間を数え始め、消えた (アンマウント) ときは止める
  useEffect(() => {
    start();
    return () => clearTimeout(timer.current);
  }, []);

  // NOTE: マウスが乗っている間・フォーカスがある間は、読み終える前に消えないよう止める (WCAG 2.2.1)
  const resumeIfIdle = () => {
    if (!hovered.current && !focused.current) start();
  };

  return (
    <div
      class={styles.toast({ tone: item.tone })}
      role={item.tone === "danger" ? "alert" : undefined}
      onMouseEnter={() => {
        hovered.current = true;
        stop();
      }}
      onMouseLeave={() => {
        hovered.current = false;
        resumeIfIdle();
      }}
      onFocusIn={() => {
        focused.current = true;
        stop();
      }}
      onFocusOut={(event: FocusEvent) => {
        if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
          return;
        focused.current = false;
        resumeIfIdle();
      }}
    >
      <ToneIcon tone={item.tone} />
      <div class={styles.body}>
        {item.title ? (
          <p class={styles.title}>
            <span class={visuallyHidden}>{toneLabel[item.tone]}: </span>
            {item.title}
          </p>
        ) : null}
        <p class={styles.message}>
          {item.title ? null : <span class={visuallyHidden}>{toneLabel[item.tone]}: </span>}
          {item.message}
        </p>
      </div>
      <button
        type="button"
        class={styles.close}
        aria-label="通知を閉じる"
        onClick={() => dismissToast(item.id)}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M4 4l8 8M12 4l-8 8"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
  );
};

export type ToasterProps = {
  /** 最初から出す通知 (例: フォーム送信後のリダイレクト先で、サーバーから渡す「保存しました」) */
  initial?: readonly ({ message: Child } & ToastOptions)[];
  /** 同時に出す最大の件数。超えた分は古いものから閉じる (既定: 5) */
  max?: number;
};

/**
 * トーストの表示領域
 *
 * - アプリに 1 つだけ置く (island から)。toast.success() などで積まれた通知を右下 (狭い画面では下の中央) に積み重ねる。
 *   max を超えたら古いものから閉じる
 * - 領域は aria-live="polite" で、通知が出ると読み上げられる。danger は role="alert" で即座に読み上げる
 * - 自動で消える (既定 5 秒。danger は消さない)。マウスが乗っている間・フォーカスがある間は止まる。閉じるボタンでも閉じる
 */
export const Toaster = ({ initial, max = 5 }: ToasterProps) => {
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);

  useEffect(() => {
    for (const { message, ...options } of initial ?? []) showToast(message, options);
  }, []);

  // NOTE: 件数を超えた古い通知は隠すのではなく閉じる。隠しておくとタイマーが止まり、
  //       新しい通知が消えたあとに残り時間がリセットされた状態で再び出てしまうため
  useEffect(() => {
    for (const item of toasts.slice(0, Math.max(0, toasts.length - max))) dismissToast(item.id);
  }, [toasts, max]);

  return (
    <section class={styles.region} aria-label="通知" aria-live="polite">
      {toasts.slice(-max).map((item) => (
        <ToastItem key={item.id} item={item} />
      ))}
    </section>
  );
};
