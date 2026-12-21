import { space, vars } from "@portfolio/ui/vars";
import { globalStyle, style } from "@vanilla-extract/css";

/** 画面の上端からヘッダーまでの余白 */
const HEADER_TOP = space(3);
/** ヘッダーの高さ */
const HEADER_HEIGHT = space(14);

/**
 * 固定したヘッダーが占める高さ (上端の余白 + ヘッダー + 下の余白)
 * NOTE: ヘッダーの下に隠れないよう、ページの先頭の余白・アンカーへの移動 (scroll-padding-top) に使う
 */
export const HEADER_SPACE = `calc(${HEADER_TOP} + ${HEADER_HEIGHT} + ${space(4)})`;

/**
 * ヘッダー・一覧のページの枠の最大幅と左右の余白
 * NOTE: 枠の幅を min(100%, PAGE_MAX_WIDTH)、左右の余白を PAGE_PADDING_INLINE にすると、中身の幅がヘッダーの幅とそろう
 */
export const PAGE_MAX_WIDTH = "64rem";
export const PAGE_PADDING_INLINE = space(6);

/**
 * 画面の上部に固定するヘッダー (常に最前面)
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
  // NOTE: 浮いているように見せる (半透明の背景 + 背景のぼかし + 角丸 + 影)
  border: `1px solid color-mix(in oklab, ${vars.color.border} 70%, transparent)`,
  borderRadius: vars.radius.full,
  backgroundColor: `color-mix(in oklab, ${vars.color.surface} 72%, transparent)`,
  backdropFilter: "blur(12px) saturate(1.4)",
  WebkitBackdropFilter: "blur(12px) saturate(1.4)",
  boxShadow: vars.shadow.lg,
  color: vars.color.foreground,
  "@media": {
    "(max-width: 30rem)": { paddingInline: space(2), gap: space(2) },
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
  "@media": {
    "(max-width: 30rem)": { height: space(5) },
  },
});

export const nav = style({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  gap: space(2),
  "@media": {
    "(max-width: 30rem)": { gap: 0 },
  },
});

/** メニューの右端のテーマの切り替え (リンクとの間に区切り線を入れる) */
export const themeToggle = style({
  display: "flex",
  alignItems: "center",
  paddingInlineStart: space(3),
  paddingInlineEnd: space(2),
  borderInlineStart: `1px solid color-mix(in oklab, ${vars.color.border} 70%, transparent)`,
  "@media": {
    // NOTE: 狭い画面ではロゴの幅を残すため、区切り線を出さずに詰める
    "(max-width: 30rem)": { paddingInline: space(1), borderInlineStart: "none" },
  },
});

// NOTE: 狭い画面では、アイコンとスイッチの間の余白を詰める
globalStyle(`${themeToggle} label`, {
  "@media": { "(max-width: 30rem)": { gap: space(1.5) } },
});

export const navList = style({
  display: "flex",
  alignItems: "center",
  gap: space(1),
  listStyle: "none",
});

/** テキストリンク (About / Blog / Product)。hover で背景を塗る */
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
    "(max-width: 30rem)": { paddingInline: space(1.5), fontSize: vars.fontSize.xs },
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});
