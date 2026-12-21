import { globalStyle, style } from "@vanilla-extract/css";
import { HEADER_SPACE } from "./site-header.css";

/**
 * アンカー (例: /#profile) へ移動したときに、移動先の先頭が固定したヘッダーの下に隠れないようにする
 * NOTE: window.scrollTo には効かない (Home の自動スクロールの行き先は変わらない)
 */
globalStyle("html", { scrollPaddingTop: HEADER_SPACE });

/**
 * ページの中身。先頭が固定したヘッダーの下に隠れないよう、ヘッダーの分だけ下げる
 * NOTE: Home はプロフィールをヘッダーの下まで広げるため、Home 側 (home.css.ts の main) で打ち消す
 */
export const content = style({ paddingTop: HEADER_SPACE });
