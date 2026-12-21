/**
 * 公開サイトのテーマ (Light / Dark)
 *
 * - 既定 (閲覧者がまだ切り替えていないとき) はデバイスの設定 (prefers-color-scheme) に従う。<html> に data-theme を付けない
 * - ヘッダーのトグル (ThemeToggle) で切り替えると <html> の data-theme を light / dark にし、その値を localStorage に保存する
 *   (ページ移動・再読み込み後も引き継ぐ)
 * - テーマの配色の切り替えは pkg/ui の theme.css.ts が data-theme と prefers-color-scheme で行う
 *
 * NOTE: ヘッダーは pages/layout.tsx で静的な HTML として描画され、layout に置いた island はハイドレーションされない。
 *       そのため、切り替えの処理は React ではなく <head> のインラインスクリプト (THEME_SCRIPT) で行う
 */
export type Theme = "light" | "dark";

/** 選んだテーマを保存する localStorage のキー */
export const THEME_STORAGE_KEY = "theme";

/** テーマの切り替えのトグル (<input type="checkbox">) に付ける属性。ON = Dark */
export const THEME_TOGGLE_ATTR = "data-theme-toggle";

/**
 * トグルの状態を表示中のテーマに合わせ直すイベント (document に dispatch する)
 * NOTE: DOM の読み込み後にトグルを描画するとき (Storybook の story など) に使う
 */
export const THEME_SYNC_EVENT = "theme:sync";

export const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

/**
 * テーマを反映・切り替えるスクリプト (<head> のインラインスクリプト。void.config.ts の head.script で全ページに入れる)
 *
 * 1. 保存したテーマがあれば、描画前に <html> の data-theme に反映する (読み込み時の配色のちらつきを防ぐ)
 * 2. DOM の読み込み後、トグルの状態 (checked) を表示中のテーマ (data-theme、なければデバイスの設定) に合わせる
 * 3. トグルを切り替えたら data-theme を変えて保存する
 * 4. まだ切り替えていない (保存していない) 間にデバイスの設定が変わったら、トグルの状態も合わせる
 * 5. THEME_SYNC_EVENT を受け取ったら、トグルの状態を合わせ直す
 *
 * NOTE: ストレージが使えない環境 (プライベートブラウズの制限など) では保存せず、表示中のページの切り替えだけを行う
 */
export const THEME_SCRIPT = `(function(){
var KEY=${JSON.stringify(THEME_STORAGE_KEY)},SEL="input[${THEME_TOGGLE_ATTR}]",root=document.documentElement;
function stored(){try{var t=localStorage.getItem(KEY);return t==="light"||t==="dark"?t:null}catch(e){return null}}
var mq=typeof matchMedia==="function"?matchMedia("(prefers-color-scheme: dark)"):null;
function current(){var t=root.dataset.theme;return t==="light"||t==="dark"?t:(mq&&mq.matches?"dark":"light")}
function sync(){var list=document.querySelectorAll(SEL),dark=current()==="dark";for(var i=0;i<list.length;i++)list[i].checked=dark}
var s=stored();if(s)root.dataset.theme=s;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",sync);else sync();
document.addEventListener("change",function(e){var el=e.target;if(!el||!el.matches||!el.matches(SEL))return;var t=el.checked?"dark":"light";root.dataset.theme=t;try{localStorage.setItem(KEY,t)}catch(err){}sync()});
if(mq&&mq.addEventListener)mq.addEventListener("change",function(){if(!stored())sync()});
document.addEventListener(${JSON.stringify(THEME_SYNC_EVENT)},sync);
})();`;
