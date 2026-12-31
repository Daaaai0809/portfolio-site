import { space, vars } from "@portfolio/ui/vars";
import { globalStyle, style } from "@vanilla-extract/css";
import {
  floatingBorder,
  HEADER_TOP,
  MENU_BUTTON_SIZE,
  MOBILE_LAYOUT,
  logoLink as headerLogoLink,
  navLink as headerNavLink,
} from "./site-header.css";

/** スライドインにかける時間 */
const DURATION = "450ms";
/** 緩急 (勢いよく動き出し、止まる手前でゆっくりになる) */
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
/** 画面の右端からアイコンのボタンまでの余白 */
const BUTTON_INSET = space(3);

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** モバイル版のメニュー全体 (広い画面では表示しない) */
export const root = style({
  display: "none",
  "@media": { [MOBILE_LAYOUT]: { display: "block" } },
});

/**
 * 左からスライドインするメニュー (popover)。アイコンに重ならないよう、ボタンの手前までの幅にする
 * NOTE: 閉じている間はブラウザの既定のスタイルで display: none になる。display は開いているときだけ指定する
 */
export const menu = style({
  position: "fixed",
  inset: "0 auto 0 0",
  // NOTE: 閉じるアニメーションの間、最前面のレイヤーから先に外れるブラウザ (Safari など) でも背景より手前に表示する
  zIndex: 1002,
  width: `calc(100% - ${BUTTON_INSET} - ${MENU_BUTTON_SIZE})`,
  height: "100dvh",
  maxHeight: "none",
  flexDirection: "column",
  alignItems: "center",
  gap: space(6),
  paddingInline: space(4),
  paddingBlock: space(6),
  overflowY: "auto",
  overscrollBehavior: "contain",
  borderInlineEnd: floatingBorder,
  // NOTE: ヘッダーと同じ surface の色だが、後ろのグレーの背景や本文が透けないよう不透明にする
  backgroundColor: vars.color.surface,
  boxShadow: vars.shadow.lg,
  color: vars.color.foreground,
  textAlign: "center",
  transform: "translateX(-100%)",
  transitionProperty: "transform, display, overlay",
  transitionDuration: DURATION,
  transitionTimingFunction: EASING,
  transitionBehavior: "allow-discrete",
  selectors: {
    "&:popover-open": { display: "flex", transform: "none" },
  },
  "@media": { [REDUCED_MOTION]: { transition: "none" } },
});

// NOTE: 開いた直後 (display: none から表示した瞬間) の位置。ここからスライドインする
globalStyle(`${menu}:popover-open`, {
  "@starting-style": { transform: "translateX(-100%)" },
});

/** メニューを開いているとき */
const OPEN = `${root}:has(${menu}:popover-open) &`;

// NOTE: メニューを開いている間は、背面のページをスクロールさせない
globalStyle(`html:has(${menu}:popover-open)`, {
  "@media": { [MOBILE_LAYOUT]: { overflow: "hidden" } },
});

/** メニューの外側をグレーで霞ませる背景 */
export const backdrop = style({
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  width: "100%",
  height: "100%",
  backgroundColor: "rgb(55 55 55 / 0.65)",
  opacity: 0,
  visibility: "hidden",
  transitionProperty: "opacity, visibility",
  transitionDuration: DURATION,
  transitionTimingFunction: "ease-out",
  selectors: { [OPEN]: { opacity: 1, visibility: "visible" } },
  "@media": { [REDUCED_MOTION]: { transition: "none" } },
});

/**
 * 画面の右上に固定するハンバーガーアイコンのボタン (背景色なし)。線の色は line で決める
 */
export const menuButton = style({
  position: "fixed",
  insetBlockStart: HEADER_TOP,
  insetInlineEnd: BUTTON_INSET,
  zIndex: 1001,
  display: "grid",
  placeItems: "center",
  width: MENU_BUTTON_SIZE,
  height: MENU_BUTTON_SIZE,
  borderRadius: vars.radius.md,
  cursor: "pointer",
  selectors: {
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "-2px" },
  },
});

/** アイコンの 3 本線を重ねて置く枠 */
export const icon = style({ display: "grid", placeItems: "center", width: space(6) });

/** 背面が暗ければ白、明るければ黒にするフィルター (明暗の差を広げてから反転する) */
const CONTRAST_FILTER = "grayscale(1) contrast(20) invert(1)";

/**
 * アイコンの線
 * NOTE: ライトテーマでも暗いプロフィールの上を通るため、テーマの文字色ではなく、背面の明るさに応じて白か黒で表示する。
 *       開いている間は、グレーの背景の上で見えるよう白にする
 */
const line = style({
  gridArea: "1 / 1",
  width: "100%",
  height: 2,
  borderRadius: vars.radius.full,
  backgroundColor: "transparent",
  backdropFilter: CONTRAST_FILTER,
  WebkitBackdropFilter: CONTRAST_FILTER,
  transitionProperty: "transform, opacity, background-color",
  transitionDuration: DURATION,
  transitionTimingFunction: EASING,
  selectors: { [OPEN]: { backgroundColor: "#fff" } },
  "@media": { [REDUCED_MOTION]: { transition: "none" } },
});

/** 上の線 (開くと「×」の片方になる) */
export const lineTop = style([
  line,
  { transform: "translateY(-7px)", selectors: { [OPEN]: { transform: "rotate(45deg)" } } },
]);

/** 中央の線 (開くと縮んで消える) */
export const lineMiddle = style([
  line,
  { selectors: { [OPEN]: { transform: "scaleX(0)", opacity: 0 } } },
]);

/** 下の線 (開くと「×」のもう片方になる) */
export const lineBottom = style([
  line,
  { transform: "translateY(7px)", selectors: { [OPEN]: { transform: "rotate(-45deg)" } } },
]);

/** 最上部のロゴ (Home へのリンク) */
export const logoLink = style([headerLogoLink, { maxWidth: "100%" }]);

export const logo = style({ display: "block", height: space(8), width: "auto", maxWidth: "100%" });

/** 中央のリンク。余った高さの中央に置く */
export const nav = style({ marginBlock: "auto" });

export const navList = style({
  display: "grid",
  justifyItems: "center",
  gap: space(4),
  listStyle: "none",
});

/** リンク。hover などの見た目はヘッダーと同じにし、押しやすい大きさにする */
export const navLink = style([
  headerNavLink,
  { paddingInline: space(6), paddingBlock: space(3), fontSize: vars.fontSize.lg },
]);

/** 最下部のコピーライト */
export const copyright = style({
  flexShrink: 0,
  fontSize: vars.fontSize.xs,
  lineHeight: vars.lineHeight.normal,
  color: vars.color.muted,
});
