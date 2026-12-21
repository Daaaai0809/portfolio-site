import { space, vars } from "@portfolio/ui/vars";
import { globalStyle, style } from "@vanilla-extract/css";
import { HEADER_SPACE, PAGE_MAX_WIDTH, PAGE_PADDING_INLINE } from "./site-header.css";

// ---- ページの枠 ----

/** ブログの一覧・記事のページの枠 (中身の幅をヘッダーの幅にそろえる) */
export const page = style({
  display: "grid",
  alignContent: "start",
  gap: space(8),
  width: `min(100%, ${PAGE_MAX_WIDTH})`,
  marginInline: "auto",
  paddingInline: PAGE_PADDING_INLINE,
  paddingBlock: space(16),
});

/** 一覧の見出し (Home のセクションの見出しと同じく中央に置く) */
export const pageHeading = style({
  margin: 0,
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  textAlign: "center",
});

/** 一覧が空・読み込めなかったときのメッセージ */
export const message = style({
  margin: 0,
  paddingBlock: space(8),
  textAlign: "center",
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
});

/** 記事のページの枠 (本文の右側に目次を置くため、一覧より広くする) */
export const articlePage = style([page, { width: "min(100%, 90rem)" }]);

/** ほかの記事の一覧を左に置く幅 (これより狭いと、一覧を記事の下に置く) */
const SIDE_LIST_LAYOUT = "screen and (min-width: 80rem)";

/**
 * 記事のページの並び (ほかの記事の一覧・記事)
 * 画面が広いと、ほかの記事の一覧 (左) と記事 (右) の 2 列にする。狭いと記事 → 一覧の 1 列
 */
export const articleLayout = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateAreas: '"article" "side"',
  gap: space(12),
  "@media": {
    [SIDE_LIST_LAYOUT]: {
      gridTemplateColumns: "15rem minmax(0, 1fr)",
      gridTemplateAreas: '"side article"',
      columnGap: space(10),
    },
  },
});

export const articleMain = style({
  gridArea: "article",
  display: "grid",
  alignContent: "start",
  gap: space(8),
  minWidth: 0,
});

/**
 * ほかの記事の一覧の置き場所。画面が広いと左に固定し、画面の高さに収めて一覧の中だけでスクロールする
 * NOTE: ページを開いた直後 (固定される前、固定ヘッダーの分 HEADER_SPACE とページの上の余白 space(16) の下にある状態) でも
 *       一覧の下端が画面に収まるよう、高さは「画面の高さ - ヘッダーの分 - 上の余白 - 下の余白 space(8)」にする
 *       (ページをスクロールしなくても一覧の最後まで見られる)。固定する位置はヘッダーのすぐ下 (HEADER_SPACE)
 */
export const sideArea = style({
  gridArea: "side",
  display: "grid",
  minHeight: 0,
  "@media": {
    [SIDE_LIST_LAYOUT]: {
      position: "sticky",
      top: HEADER_SPACE,
      alignSelf: "start",
      height: `calc(100svh - ${HEADER_SPACE} - ${space(24)})`,
    },
  },
});

// ---- タグ ----

export const tagList = style({
  display: "flex",
  flexWrap: "wrap",
  gap: space(2),
  margin: 0,
  padding: 0,
  listStyle: "none",
});

/** タグのリンク (aria-pressed="true" / aria-current で選択中の見た目) */
export const tag = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(1.5),
  paddingBlock: space(1),
  paddingInline: space(3),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  backgroundColor: vars.color.surface,
  color: vars.color.foreground,
  fontSize: vars.fontSize.sm,
  lineHeight: vars.lineHeight.tight,
  textDecoration: "none",
  transitionProperty: "background-color, border-color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
    "&[aria-current='true']": {
      backgroundColor: vars.color.primary[600],
      borderColor: vars.color.primary[600],
      color: vars.color.onPrimary,
    },
  },
});

/** 記事に付いたタグ (一覧・記事の中の小さいもの) */
export const tagSmall = style([
  tag,
  { paddingBlock: space(0.5), paddingInline: space(2), fontSize: vars.fontSize.xs },
]);

// ---- 一覧 ----

export const list = style({
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderTop: `1px solid ${vars.color.border}`,
});

/**
 * 一覧の 1 件 (記事全体をクリックで記事へ移れるようにする)
 * NOTE: タグはタグの一覧へのリンクのため、記事全体を <a> で包まず、タイトルのリンク (itemLink) の ::after を記事全体に広げる
 */
export const item = style({
  position: "relative",
  display: "grid",
  gap: space(2),
  paddingBlock: space(5),
  paddingInline: space(4),
  borderBottom: `1px solid ${vars.color.border}`,
  transitionProperty: "background-color",
  transitionDuration: "200ms",
  transitionTimingFunction: "ease-out",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover },
  },
});

export const itemTitle = style({
  margin: 0,
  fontSize: vars.fontSize.lg,
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
});

export const itemLink = style({
  color: vars.color.foreground,
  textDecoration: "none",
  transitionProperty: "color",
  transitionDuration: "200ms",
  transitionTimingFunction: "ease-out",
  selectors: {
    // リンクの範囲を記事全体に広げる
    "&::after": { content: '""', position: "absolute", inset: 0 },
    [`${item}:hover &`]: { color: vars.color.link },
    "&:focus-visible": { outline: "none" },
    "&:focus-visible::after": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "-2px" },
  },
});

/** 一覧の記事の下の段 (タグを左、投稿日・閲覧数を右端に置く。狭いと折り返す) */
export const itemFooter = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-end",
  justifyContent: "space-between",
  gap: `${space(2)} ${space(4)}`,
});

// タグのリンクだけを記事全体に広げたリンク (itemLink の ::after) より前に出し、タグをクリックできるようにする
globalStyle(`${itemFooter} a`, { position: "relative", zIndex: 1 });

/** 投稿日・編集日・閲覧数の並び */
export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  gap: `${space(1)} ${space(4)}`,
  margin: 0,
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
  fontVariantNumeric: "tabular-nums",
});

export const metaItem = style({ display: "flex", gap: space(1.5) });

export const metaTerm = style({ fontWeight: vars.fontWeight.medium });

export const metaValue = style({ margin: 0 });

/**
 * 一覧の記事の投稿日・閲覧数 (タグがない・折り返したときも右端に寄せる)
 * NOTE: meta の margin: 0 を上書きするため、meta より後に定義する
 */
export const itemMeta = style({ marginInlineStart: "auto", justifyContent: "flex-end" });

// ---- 記事 ----

/** 目次を置く幅 (これより狭いと、目次を本文の上に置く) */
const TOC_LAYOUT = "screen and (min-width: 64rem)";

/**
 * 記事 (見出し・目次・本文)
 * 画面が広いと、見出しの下を本文 (左) と目次 (右) の 2 列にする。狭いと見出し → 目次 → 本文の 1 列
 */
export const article = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateAreas: '"header" "toc" "body"',
  gap: space(10),
  "@media": {
    [TOC_LAYOUT]: {
      gridTemplateColumns: "minmax(0, 1fr) 16rem",
      gridTemplateAreas: '"header header" "body toc"',
      columnGap: space(12),
    },
  },
});

export const articleBody = style({ gridArea: "body", minWidth: 0 });

// ---- ほかの記事の一覧 ----

export const sideList = style({
  display: "grid",
  gridTemplateRows: "auto minmax(0, 1fr)",
  gap: space(3),
  minHeight: 0,
  maxHeight: "100%",
  padding: space(4),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
});

/** 一覧の中だけでスクロールする (端まで来てもページはスクロールさせない) */
export const sideListItems = style({
  display: "grid",
  alignContent: "start",
  gap: space(1),
  minHeight: 0,
  margin: 0,
  padding: 0,
  listStyle: "none",
  overflowY: "auto",
  overscrollBehavior: "contain",
});

export const sideListLink = style({
  display: "grid",
  gap: space(0.5),
  padding: space(2),
  borderRadius: vars.radius.md,
  color: vars.color.foreground,
  textDecoration: "none",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "-2px" },
  },
});

/** タイトルは 2 行まで (それ以降は … で省略する) */
export const sideListTitle = style({
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  lineClamp: 2,
  overflow: "hidden",
  fontSize: vars.fontSize.sm,
  lineHeight: vars.lineHeight.normal,
  overflowWrap: "anywhere",
});

export const sideListDate = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.muted,
  fontVariantNumeric: "tabular-nums",
});

// ---- 目次 ----

export const tocArea = style({
  gridArea: "toc",
  "@media": {
    [TOC_LAYOUT]: {
      // NOTE: 本文を読み進めても目次が見えるよう、右側に固定する (目次が画面より長いときはスクロールさせる)
      // NOTE: 固定ヘッダーの下に固定する
      position: "sticky",
      top: HEADER_SPACE,
      alignSelf: "start",
      maxHeight: `calc(100svh - ${HEADER_SPACE} - ${space(8)})`,
      overflowY: "auto",
    },
  },
});

export const toc = style({
  display: "grid",
  gap: space(3),
  padding: space(4),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  backgroundColor: vars.color.surface,
});

export const tocHeading = style({
  margin: 0,
  fontSize: vars.fontSize.sm,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.foreground,
});

export const tocList = style({
  display: "grid",
  gap: space(1.5),
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontSize: vars.fontSize.sm,
  lineHeight: vars.lineHeight.normal,
});

/** 入れ子の目次 (1 段ごとに字下げし、左に線を引く) */
export const tocNested = style([
  tocList,
  {
    marginTop: space(1.5),
    paddingLeft: space(3),
    borderLeft: `1px solid ${vars.color.border}`,
  },
]);

export const tocLink = style({
  color: vars.color.muted,
  textDecoration: "none",
  overflowWrap: "anywhere",
  selectors: {
    "&:hover": { color: vars.color.link, textDecoration: "underline" },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

export const articleHeader = style({
  gridArea: "header",
  display: "grid",
  gap: space(4),
  paddingBottom: space(6),
  borderBottom: `1px solid ${vars.color.border}`,
});

export const articleTitle = style({
  margin: 0,
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  overflowWrap: "anywhere",
});

export const backLink = style({
  justifySelf: "start",
  fontSize: vars.fontSize.sm,
  color: vars.color.link,
  textDecoration: "none",
  selectors: { "&:hover": { textDecoration: "underline" } },
});
