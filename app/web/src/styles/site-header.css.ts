import { space, vars } from "@portfolio/ui/vars";
import { createGlobalVar, globalStyle, style } from "@vanilla-extract/css";

/**
 * モバイル版 (ハンバーガーアイコンから開くメニュー) に切り替える画面の幅 (600px)
 * NOTE: これより狭いと、ヘッダーの中身が収まらずロゴが縮み始める。メニューの項目を増やすなど、ヘッダーの中身の幅を変えたら見直す
 */
export const MOBILE_LAYOUT = "(max-width: 37.5rem)";

/** 画面の上端からヘッダーまでの余白 */
export const HEADER_TOP = space(3);
/** ヘッダーの高さ */
const HEADER_HEIGHT = space(14);
/** モバイル版のハンバーガーアイコンのボタンの大きさ */
export const MENU_BUTTON_SIZE = space(11);

/**
 * 固定したヘッダーが占める高さ (上端の余白 + ヘッダー + 下の余白)。モバイル版ではハンバーガーアイコンが占める高さ
 * NOTE: ヘッダーの下に隠れないよう、ページの先頭の余白・アンカーへの移動 (scroll-padding-top) に使う
 */
export const HEADER_SPACE = createGlobalVar("site-header-space");

globalStyle(":root", {
  vars: { [HEADER_SPACE]: `calc(${HEADER_TOP} + ${HEADER_HEIGHT} + ${space(4)})` },
  "@media": {
    [MOBILE_LAYOUT]: {
      vars: { [HEADER_SPACE]: `calc(${HEADER_TOP} + ${MENU_BUTTON_SIZE} + ${space(2)})` },
    },
  },
});

/**
 * ヘッダー・一覧のページの枠の最大幅と左右の余白
 * NOTE: 枠の幅を min(100%, PAGE_MAX_WIDTH)、左右の余白を PAGE_PADDING_INLINE にすると、中身の幅がヘッダーの幅とそろう
 */
export const PAGE_MAX_WIDTH = "64rem";
export const PAGE_PADDING_INLINE = space(6);

/** ヘッダーとモバイル版のメニューに共通の枠線 */
export const floatingBorder = `1px solid color-mix(in oklab, ${vars.color.border} 70%, transparent)`;

/**
 * 画面の上部に固定するヘッダー (常に最前面)。モバイル版では表示しない
 * NOTE: 横幅いっぱいには広げず、Home のセクションの中身 (min(100%, 64rem) から左右の余白 space(6) を引いた幅) に合わせる
 */
export const header = style({
  position: "fixed",
  insetBlockStart: HEADER_TOP,
  insetInline: 0,
  zIndex: 1000,
  width: `calc(min(100%, ${PAGE_MAX_WIDTH}) - ${PAGE_PADDING_INLINE} * 2)`,
  height: HEADER_HEIGHT,
  marginInline: "auto",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(4),
  paddingInline: space(3),
  border: floatingBorder,
  borderRadius: vars.radius.full,
  // NOTE: 浮いているように見せる (半透明の背景 + 背景のぼかし + 角丸 + 影)
  backgroundColor: `color-mix(in oklab, ${vars.color.surface} 72%, transparent)`,
  backdropFilter: "blur(12px) saturate(1.4)",
  WebkitBackdropFilter: "blur(12px) saturate(1.4)",
  boxShadow: vars.shadow.lg,
  color: vars.color.foreground,
  "@media": {
    [MOBILE_LAYOUT]: { display: "none" },
  },
});

/** フォーカスの枠 (リンク共通) */
const focusRing = {
  "&:focus-visible": {
    outline: `2px solid ${vars.color.ring}`,
    outlineOffset: "2px",
  },
} as const;

/** メインアイコン (Home へのリンク) */
export const logoLink = style({
  display: "inline-flex",
  alignItems: "center",
  flexShrink: 1,
  minWidth: 0,
  paddingInline: space(2),
  paddingBlock: space(1),
  borderRadius: vars.radius.full,
  color: vars.color.foreground,
  textDecoration: "none",
  selectors: focusRing,
});

export const logo = style({
  display: "block",
  height: space(7),
  width: "auto",
  maxWidth: "100%",
});

export const nav = style({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: space(2),
});

/** メニューの右端のテーマの切り替え (リンクとの間に区切り線を入れる) */
export const themeToggle = style({
  display: "flex",
  alignItems: "center",
  paddingInlineStart: space(3),
  paddingInlineEnd: space(2),
  borderInlineStart: floatingBorder,
});

export const navList = style({
  display: "flex",
  alignItems: "center",
  gap: space(1),
  listStyle: "none",
});

/** テキストリンク (About / Blog / Products)。hover で背景を塗る */
export const navLink = style({
  display: "inline-block",
  paddingInline: space(4),
  paddingBlock: space(2),
  borderRadius: vars.radius.full,
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.medium,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  textDecoration: "none",
  transitionProperty: "background-color, color",
  transitionDuration: "150ms",
  selectors: {
    // NOTE: ヘッダーの背景 (半透明の surface) の上でもわかるよう、文字色を混ぜた背景にする (ライト / ダークのどちらでも見える)
    "&:hover": {
      backgroundColor: `color-mix(in oklab, ${vars.color.foreground} 14%, transparent)`,
    },
    ...focusRing,
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});
