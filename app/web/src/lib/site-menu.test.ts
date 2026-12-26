import { describe, expect, test } from "bun:test";
import { SITE_MENU_ID, SITE_MENU_SCRIPT } from "./site-menu";

/** <head> のスクリプトを偽の document で実行し、クリックを送る関数を返す */
const runScript = () => {
  let onClick: ((event: { target: unknown }) => void) | undefined;
  new Function("document", SITE_MENU_SCRIPT)({
    addEventListener: (type: string, listener: typeof onClick) => {
      if (type === "click") onClick = listener;
    },
  });
  return (target: unknown) => onClick?.({ target });
};

describe("SITE_MENU_SCRIPT", () => {
  test("メニューのリンク (の中の要素) を押すとメニューを閉じる", () => {
    let hidden = 0;
    const menu = { hidePopover: () => hidden++ };
    const link = { closest: (selector: string) => (selector === `#${SITE_MENU_ID}` ? menu : null) };
    const child = {
      closest: (selector: string) => (selector === `#${SITE_MENU_ID} a[href]` ? link : null),
    };
    runScript()(child);
    expect(hidden).toBe(1);
  });

  test("メニューのリンク以外を押しても何もしない", () => {
    const click = runScript();
    expect(() => click({ closest: () => null })).not.toThrow();
    // NOTE: document など closest を持たない対象
    expect(() => click({})).not.toThrow();
  });

  test("Popover API に対応していないブラウザでも例外を出さない", () => {
    const link = { closest: () => ({}) };
    expect(() => runScript()({ closest: () => link })).not.toThrow();
  });
});
