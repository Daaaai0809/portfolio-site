import { describe, expect, test } from "bun:test";
import { isTheme, THEME_SCRIPT, THEME_STORAGE_KEY, THEME_SYNC_EVENT } from "./theme";

type Listener = (event: { target?: unknown }) => void;

/** トグル (input[data-theme-toggle]) の代わり */
const createToggle = () => ({ checked: false, matches: () => true });

/**
 * <head> のスクリプトを、偽の document・localStorage・matchMedia で実行する
 * @param stored 保存した値 (Error のときはストレージが使えない環境)
 * @param systemDark デバイスの設定がダークか
 */
const runScript = ({
  stored = null,
  systemDark = false,
}: {
  stored?: string | null | Error;
  systemDark?: boolean;
}) => {
  const storage = new Map<string, string>();
  if (typeof stored === "string") storage.set(THEME_STORAGE_KEY, stored);
  const localStorage = {
    getItem: (key: string) => {
      if (stored instanceof Error) throw stored;
      return storage.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (stored instanceof Error) throw stored;
      storage.set(key, value);
    },
  };

  const mediaListeners: Array<() => void> = [];
  const media = {
    matches: systemDark,
    addEventListener: (_: string, listener: () => void) => mediaListeners.push(listener),
  };

  const listeners = new Map<string, Listener[]>();
  const toggle = createToggle();
  const documentElement = { dataset: {} as Record<string, string | undefined> };
  const document = {
    documentElement,
    readyState: "complete",
    querySelectorAll: () => [toggle],
    addEventListener: (type: string, listener: Listener) =>
      listeners.set(type, [...(listeners.get(type) ?? []), listener]),
  };
  const dispatch = (type: string, event: { target?: unknown } = {}) => {
    for (const listener of listeners.get(type) ?? []) listener(event);
  };

  new Function("localStorage", "document", "matchMedia", THEME_SCRIPT)(
    localStorage,
    document,
    () => media,
  );

  return {
    toggle,
    storage,
    dataset: documentElement.dataset,
    /** トグルを切り替える */
    change: (checked: boolean) => {
      toggle.checked = checked;
      dispatch("change", { target: toggle });
    },
    /** デバイスの設定を変える */
    changeSystem: (dark: boolean) => {
      media.matches = dark;
      for (const listener of mediaListeners) listener();
    },
    dispatch,
  };
};

describe("THEME_SCRIPT", () => {
  test("保存していないときは data-theme を付けず、トグルはデバイスの設定に合わせる", () => {
    const light = runScript({ systemDark: false });
    expect(light.dataset.theme).toBeUndefined();
    expect(light.toggle.checked).toBe(false);

    const dark = runScript({ systemDark: true });
    expect(dark.dataset.theme).toBeUndefined();
    expect(dark.toggle.checked).toBe(true);
  });

  test("保存した light / dark を data-theme とトグルに反映する (デバイスの設定より優先)", () => {
    const light = runScript({ stored: "light", systemDark: true });
    expect(light.dataset.theme).toBe("light");
    expect(light.toggle.checked).toBe(false);

    const dark = runScript({ stored: "dark", systemDark: false });
    expect(dark.dataset.theme).toBe("dark");
    expect(dark.toggle.checked).toBe(true);
  });

  test("不正な保存値は無視する", () => {
    const result = runScript({ stored: "blue", systemDark: true });
    expect(result.dataset.theme).toBeUndefined();
    expect(result.toggle.checked).toBe(true);
  });

  test("トグルを切り替えると data-theme を変えて保存する", () => {
    const result = runScript({ systemDark: false });
    result.change(true);
    expect(result.dataset.theme).toBe("dark");
    expect(result.storage.get(THEME_STORAGE_KEY)).toBe("dark");

    result.change(false);
    expect(result.dataset.theme).toBe("light");
    expect(result.storage.get(THEME_STORAGE_KEY)).toBe("light");
  });

  test("保存していない間はデバイスの設定の変更にトグルを合わせ、保存した後は合わせない", () => {
    const result = runScript({ systemDark: false });
    result.changeSystem(true);
    expect(result.toggle.checked).toBe(true);

    result.change(false);
    result.changeSystem(true);
    expect(result.toggle.checked).toBe(false);
  });

  test("同期のイベントでトグルの状態を合わせ直す", () => {
    const result = runScript({ systemDark: true });
    result.toggle.checked = false;
    result.dispatch(THEME_SYNC_EVENT);
    expect(result.toggle.checked).toBe(true);
  });

  test("ストレージが使えないときも例外を出さず、表示中のページは切り替える", () => {
    const result = runScript({ stored: new Error("SecurityError") });
    expect(result.dataset.theme).toBeUndefined();
    result.change(true);
    expect(result.dataset.theme).toBe("dark");
  });
});

describe("isTheme", () => {
  test("light / dark だけを受け付ける", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("system")).toBe(false);
    expect(isTheme(undefined)).toBe(false);
  });
});
