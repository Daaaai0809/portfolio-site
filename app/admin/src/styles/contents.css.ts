// NOTE: ブログ・Product の一覧とエディタ、共通の部品 (components/shared/) のスタイル
import { space, vars } from "@portfolio/ui/vars";
import { keyframes, style, styleVariants } from "@vanilla-extract/css";

export const page = style({ display: "flex", flexDirection: "column", gap: space(6) });

export const header = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(4),
  flexWrap: "wrap",
});

export const title = style({ fontSize: vars.fontSize["2xl"], fontWeight: vars.fontWeight.bold });

export const error = style({ color: vars.color.dangerText });

/** モーダル内・フォームの上の操作の失敗 */
export const alert = style({
  padding: `${space(2)} ${space(3)}`,
  color: vars.color.dangerText,
  border: `1px solid ${vars.color.dangerText}`,
  borderRadius: vars.radius.md,
  fontSize: vars.fontSize.sm,
});

export const empty = style({
  padding: space(8),
  textAlign: "center",
  color: vars.color.muted,
  border: `1px dashed ${vars.color.borderStrong}`,
  borderRadius: vars.radius.lg,
});

// ---- 一覧の絞り込み ----

export const filters = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-end",
  gap: space(3),
  padding: space(4),
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
});

export const filterItem = style({
  display: "flex",
  flexDirection: "column",
  gap: space(1),
  fontSize: vars.fontSize.sm,
});

export const filterKeyword = style([filterItem, { flex: "1 1 16rem" }]);

export const filterLabel = style({ fontWeight: vars.fontWeight.bold, color: vars.color.muted });

export const keywordRow = style({ display: "flex", gap: space(2) });

export const filterActions = style({ display: "flex", gap: space(2), marginInlineStart: "auto" });

// ---- タグの選択 ----

export const tagPicker = style({
  display: "flex",
  flexWrap: "wrap",
  gap: space(2),
  margin: 0,
  padding: 0,
  border: "none",
  minWidth: 0,
});

export const tagOption = style({
  display: "inline-flex",
  alignItems: "center",
  gap: space(1.5),
  padding: `${space(1)} ${space(3)}`,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  fontSize: vars.fontSize.sm,
  cursor: "pointer",
  userSelect: "none",
  selectors: {
    "&:has(input:checked)": {
      background: vars.color.primary[50],
      borderColor: vars.color.primary[300],
      color: vars.color.primary[900],
    },
    "&:has(input:focus-visible)": {
      outline: `2px solid ${vars.color.primary[500]}`,
      outlineOffset: "2px",
    },
    "&:has(input:disabled)": { opacity: 0.6, cursor: "not-allowed" },
  },
});

export const tagPickerEmpty = style({ color: vars.color.muted, fontSize: vars.fontSize.sm });

export const popoverBody = style({
  display: "flex",
  flexDirection: "column",
  gap: space(3),
  maxWidth: "24rem",
});

// ---- 一覧の表 ----

export const summary = style({ color: vars.color.muted, fontSize: vars.fontSize.sm });

export const tableWrapper = style({
  overflowX: "auto",
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.xs,
});

export const table = style({
  width: "100%",
  borderCollapse: "collapse",
  fontSize: vars.fontSize.sm,
});

export const headCell = style({
  padding: `${space(2)} ${space(3)}`,
  textAlign: "left",
  fontWeight: vars.fontWeight.bold,
  color: vars.color.muted,
  borderBottom: `1px solid ${vars.color.border}`,
  whiteSpace: "nowrap",
});

export const cell = style({
  padding: `${space(3)} ${space(2.5)}`,
  borderBottom: `1px solid ${vars.color.border}`,
  verticalAlign: "middle",
  selectors: {
    "tr:last-child > &": { borderBottom: "none" },
  },
});

export const titleCell = style({
  minWidth: "10rem",
  textAlign: "left",
  fontWeight: vars.fontWeight.bold,
  overflowWrap: "anywhere",
});

export const titleLink = style({
  color: "inherit",
  textDecoration: "none",
  ":hover": { textDecoration: "underline" },
});

export const nowrap = style({ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" });

export const numeric = style({ textAlign: "right" });

export const dateTime = style({
  display: "flex",
  flexDirection: "column",
  fontSize: vars.fontSize.xs,
});

export const muted = style({ color: vars.color.muted });

export const tags = style({ display: "flex", flexWrap: "wrap", gap: space(1), minWidth: "6rem" });

export const tag = style({
  padding: `${space(0.5)} ${space(2)}`,
  background: vars.color.background,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  fontSize: vars.fontSize.xs,
  whiteSpace: "nowrap",
});

const badgeBase = style({
  display: "inline-block",
  padding: `${space(0.5)} ${space(2)}`,
  borderRadius: vars.radius.full,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.bold,
  whiteSpace: "nowrap",
});

export const status = styleVariants({
  published: [
    badgeBase,
    {
      background: vars.color.primary[50],
      color: vars.color.primary[900],
      border: `1px solid ${vars.color.primary[300]}`,
    },
  ],
  draft: [
    badgeBase,
    {
      background: vars.color.background,
      color: vars.color.muted,
      border: `1px dashed ${vars.color.borderStrong}`,
    },
  ],
});

// ---- ページネーション ----

export const pagination = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(3),
  flexWrap: "wrap",
});

export const pageList = style({
  display: "flex",
  alignItems: "center",
  gap: space(1),
  listStyle: "none",
  margin: 0,
  padding: 0,
  flexWrap: "wrap",
});

export const pageLink = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: "2.25rem",
  height: "2.25rem",
  paddingInline: space(2),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  color: "inherit",
  textDecoration: "none",
  fontVariantNumeric: "tabular-nums",
  selectors: {
    '&[aria-current="page"]': {
      background: vars.color.primary[600],
      borderColor: vars.color.primary[600],
      color: vars.color.onPrimary,
      fontWeight: vars.fontWeight.bold,
    },
    '&[aria-disabled="true"]': { opacity: 0.4, pointerEvents: "none" },
  },
});

export const pageGap = style({ paddingInline: space(1), color: vars.color.muted });

// ---- エディタ ----

export const editor = style({ display: "flex", flexDirection: "column", gap: space(5) });

export const editorMeta = style({
  display: "flex",
  flexWrap: "wrap",
  gap: `${space(2)} ${space(6)}`,
  margin: 0,
  fontSize: vars.fontSize.sm,
  fontVariantNumeric: "tabular-nums",
});

export const editorMetaLabel = style({ color: vars.color.muted, fontSize: vars.fontSize.xs });

export const editorMetaValue = style({ margin: 0, fontWeight: vars.fontWeight.bold });

export const editorSummary = style({
  display: "flex",
  flexDirection: "column",
  gap: space(2),
  padding: space(4),
  borderRadius: vars.radius.md,
  background: vars.color.surface,
});

export const editorSummaryText = style({ margin: 0, fontSize: vars.fontSize.sm });

export const bodyField = style({ display: "flex", flexDirection: "column", gap: space(2) });

export const bodyHeader = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(3),
  flexWrap: "wrap",
});

export const tabs = style({
  display: "inline-flex",
  gap: space(1),
  padding: space(1),
  background: vars.color.background,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
});

export const tab = style({
  padding: `${space(1)} ${space(3)}`,
  border: "none",
  borderRadius: vars.radius.sm,
  background: "transparent",
  color: vars.color.muted,
  font: "inherit",
  fontSize: vars.fontSize.sm,
  cursor: "pointer",
  selectors: {
    '&[aria-selected="true"]': {
      background: vars.color.surface,
      color: "inherit",
      fontWeight: vars.fontWeight.bold,
      boxShadow: vars.shadow.xs,
    },
    "&:focus-visible": { outline: `2px solid ${vars.color.primary[500]}`, outlineOffset: "2px" },
  },
});

export const bodyInput = style({
  minHeight: "28rem",
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.sm,
  lineHeight: 1.7,
  resize: "vertical",
});

export const preview = style({
  minHeight: "28rem",
  padding: space(6),
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  overflowWrap: "anywhere",
});

export const previewTitle = style({
  marginBottom: space(6),
  fontSize: vars.fontSize["3xl"],
  fontWeight: vars.fontWeight.bold,
});

export const previewEmpty = style({ color: vars.color.muted });

export const fieldError = style({ color: vars.color.dangerText, fontSize: vars.fontSize.sm });

export const fieldLabel = style({ fontWeight: vars.fontWeight.bold, fontSize: vars.fontSize.sm });

export const editorFooter = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: space(3),
  flexWrap: "wrap",
  paddingTop: space(4),
  borderTop: `1px solid ${vars.color.border}`,
});

export const editorActions = style({ display: "flex", gap: space(2), marginInlineStart: "auto" });

/** 「ブログを書く」(Button の primary と同じ見た目のリンク) */
export const newLink = style({
  display: "inline-flex",
  alignItems: "center",
  height: "2.5rem",
  paddingInline: space(4),
  background: vars.color.primary[600],
  color: vars.color.onPrimary,
  borderRadius: vars.radius.md,
  fontWeight: vars.fontWeight.bold,
  fontSize: vars.fontSize.sm,
  textDecoration: "none",
  ":hover": { background: vars.color.primary[700] },
  ":focus-visible": { outline: `2px solid ${vars.color.primary[500]}`, outlineOffset: "2px" },
});

export const newTag = style({
  display: "flex",
  flexDirection: "column",
  gap: space(1),
  maxWidth: "28rem",
});

// ---- 記法の挿入ボタン ----

export const toolbar = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(1),
  padding: space(1),
  background: vars.color.surface,
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
});

export const toolbarGroup = style({
  display: "flex",
  gap: space(0.5),
  selectors: {
    "& + &": { paddingInlineStart: space(1), borderInlineStart: `1px solid ${vars.color.border}` },
  },
});

export const toolbarButton = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "2rem",
  height: "2rem",
  padding: 0,
  border: "none",
  borderRadius: vars.radius.sm,
  background: "transparent",
  color: vars.color.foreground,
  cursor: "pointer",
  ":hover": { background: vars.color.surfaceHover },
  ":focus-visible": { outline: `2px solid ${vars.color.primary[500]}`, outlineOffset: "1px" },
  ":disabled": { opacity: 0.4, cursor: "not-allowed" },
});

export const bodyPanel = style({
  display: "flex",
  flexDirection: "column",
  gap: space(2),
  selectors: { "&[hidden]": { display: "none" } },
});

export const toolbarArea = style({ display: "flex", flexDirection: "column", gap: space(2) });

export const toolbarStatus = style({
  marginInlineStart: "auto",
  paddingInline: space(2),
  color: vars.color.muted,
  fontSize: vars.fontSize.sm,
});

const spin = keyframes({ to: { transform: "rotate(360deg)" } });

export const toolbarSpinner = style({
  width: "14px",
  height: "14px",
  border: `2px solid ${vars.color.border}`,
  borderTopColor: vars.color.foreground,
  borderRadius: "50%",
  animation: `${spin} 0.8s linear infinite`,
  "@media": { "(prefers-reduced-motion: reduce)": { animationDuration: "2.4s" } },
});

export const youTubeForm = style({
  display: "flex",
  flexDirection: "column",
  gap: space(1),
  maxWidth: "40rem",
});
