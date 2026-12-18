import type { ReactNode } from "react";

export type ToastTone = "success" | "info" | "caution" | "danger";

export type ToastOptions = {
  /** 見出し (省略可)。本文は message */
  title?: ReactNode;
  tone?: ToastTone;
  /** 自動で消えるまでの時間 (ms)。0 で自動では消さない。既定: 5000 (danger は 0) */
  duration?: number;
};

export type Toast = {
  id: string;
  message: ReactNode;
  title?: ReactNode;
  tone: ToastTone;
  duration: number;
};

type Listener = () => void;

const DEFAULT_DURATION = 5000;

const EMPTY: readonly Toast[] = [];
let toasts: readonly Toast[] = EMPTY;
let counter = 0;
const listeners = new Set<Listener>();

const emit = () => {
  for (const listener of listeners) listener();
};

/** Toaster が購読する (useSyncExternalStore) */
export const toastStore = {
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => toasts,
  getServerSnapshot: (): readonly Toast[] => EMPTY,
};

/** 通知を出す。戻り値の id で dismissToast できる */
const show = (message: ReactNode, options: ToastOptions = {}): string => {
  const tone = options.tone ?? "info";
  const id = `toast-${++counter}`;
  toasts = [
    ...toasts,
    {
      id,
      message,
      title: options.title,
      tone,
      // NOTE: エラーは読み終える前に消えないよう、既定では自動で消さない
      duration: options.duration ?? (tone === "danger" ? 0 : DEFAULT_DURATION),
    },
  ];
  emit();
  return id;
};

/** 通知を閉じる */
export const dismissToast = (id: string) => {
  if (!toasts.some((toast) => toast.id === id)) return;
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
};

/**
 * トーストを出す
 *
 * 例: toast.success("保存しました") / toast.danger("保存できませんでした", { title: "エラー" })
 * ブラウザ上で動くため、island (app/islands/) の中から呼ぶ。表示するには <Toaster /> を 1 つ置く
 */
export const toast = Object.assign(show, {
  success: (message: ReactNode, options?: Omit<ToastOptions, "tone">) =>
    show(message, { ...options, tone: "success" }),
  info: (message: ReactNode, options?: Omit<ToastOptions, "tone">) =>
    show(message, { ...options, tone: "info" }),
  caution: (message: ReactNode, options?: Omit<ToastOptions, "tone">) =>
    show(message, { ...options, tone: "caution" }),
  danger: (message: ReactNode, options?: Omit<ToastOptions, "tone">) =>
    show(message, { ...options, tone: "danger" }),
});
