import { globalLayer, globalStyle } from "@vanilla-extract/css";

/*
 * リセット CSS (Tailwind CSS の preflight 相当)
 *
 * ブラウザの既定のスタイル (余白・見出しの大きさ・リストの記号など) を打ち消し、見た目はコンポーネント側で決める。
 * @layer reset に入れるため、レイヤー外のスタイル (コンポーネント・アプリ) より常に優先度が低い
 */
export const reset = globalLayer("reset");

const r = (selector: string, rule: Parameters<typeof globalStyle>[1]) =>
  globalStyle(selector, { "@layer": { [reset]: rule } });

r("*, ::before, ::after, ::backdrop, ::file-selector-button", {
  boxSizing: "border-box",
  margin: 0,
  padding: 0,
  border: "0 solid",
});

r("html, :host", {
  lineHeight: 1.5,
  WebkitTextSizeAdjust: "100%",
  tabSize: 4,
  WebkitTapHighlightColor: "transparent",
});

r("hr", { height: 0, color: "inherit", borderTopWidth: 1 });
r("abbr:where([title])", { textDecoration: "underline dotted" });
r("h1, h2, h3, h4, h5, h6", { fontSize: "inherit", fontWeight: "inherit" });
r("a", { color: "inherit", textDecoration: "inherit" });
r("b, strong", { fontWeight: "bolder" });
r("code, kbd, samp, pre", { fontFamily: "var(--font-mono)", fontSize: "1em" });
r("small", { fontSize: "80%" });
r("sub, sup", { fontSize: "75%", lineHeight: 0, position: "relative", verticalAlign: "baseline" });
r("sub", { bottom: "-0.25em" });
r("sup", { top: "-0.5em" });
r("table", { textIndent: 0, borderColor: "inherit", borderCollapse: "collapse" });
r(":-moz-focusring", { outline: "auto" });
r("progress", { verticalAlign: "baseline" });
r("summary", { display: "list-item" });
r("ol, ul, menu", { listStyle: "none" });
r("img, svg, video, canvas, audio, iframe, embed, object", {
  display: "block",
  verticalAlign: "middle",
});
r("img, video", { maxWidth: "100%", height: "auto" });
r("button, input, select, optgroup, textarea, ::file-selector-button", {
  font: "inherit",
  fontFeatureSettings: "inherit",
  fontVariationSettings: "inherit",
  letterSpacing: "inherit",
  color: "inherit",
  borderRadius: 0,
  backgroundColor: "transparent",
  opacity: 1,
});
r(":where(select:is([multiple], [size])) optgroup", { fontWeight: "bolder" });
r("::placeholder", { opacity: 1, color: "color-mix(in oklab, currentcolor 50%, transparent)" });
r("textarea", { resize: "vertical" });
r("::-webkit-search-decoration", { WebkitAppearance: "none" });
r("::-webkit-date-and-time-value", { minHeight: "1lh", textAlign: "inherit" });
r("::-webkit-datetime-edit", { display: "inline-flex" });
r(":-moz-ui-invalid", { boxShadow: "none" });
r("button, input:where([type='button'], [type='reset'], [type='submit']), ::file-selector-button", {
  appearance: "button",
});
r("::-webkit-inner-spin-button, ::-webkit-outer-spin-button", { height: "auto" });
r("[hidden]:where(:not([hidden='until-found']))", { display: "none !important" });
