/**
 * モバイル版のヘッダーメニュー (Popover API で開閉する)
 *
 * - 開閉・背景の押下・Esc はブラウザの標準の動作 (popover 属性と popovertarget) に任せる
 * - 標準の動作にない「リンクを押したら閉じる」だけを <head> のインラインスクリプト (SITE_MENU_SCRIPT) で行う
 *
 * NOTE: ヘッダーは pages/layout.tsx で静的な HTML として描画されるため、React の状態は使えない (lib/theme.ts と同じ)
 */

/** メニュー (popover) の id。開閉のボタンの popovertarget に指定する */
export const SITE_MENU_ID = "site-menu";

/**
 * メニューのリンクを押したら閉じるスクリプト (void.config.ts の head.script で全ページに入れる)
 * NOTE: About (/#about) は Home では同じページ内の移動になり、閉じないとメニューが開いたまま残る
 */
export const SITE_MENU_SCRIPT = `(function(){
document.addEventListener("click",function(e){
var el=e.target,link=el&&el.closest?el.closest("#${SITE_MENU_ID} a[href]"):null;if(!link)return;
var menu=link.closest("#${SITE_MENU_ID}");if(menu&&menu.hidePopover)menu.hidePopover();
});
})();`;

/**
 * メニューを開いて表示しているか
 * NOTE: 開いたまま画面を広げるとメニューは表示されなくなる (CSS) ため、表示しているかも確認する。
 *       Popover API に対応していないブラウザでは :popover-open で例外になるため、先に対応を確認する
 */
export const isSiteMenuOpen = (): boolean => {
  const menu = document.getElementById(SITE_MENU_ID);
  if (!menu || typeof menu.showPopover !== "function") return false;
  return menu.matches(":popover-open") && menu.getClientRects().length > 0;
};
