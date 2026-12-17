import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: Menu の story 用のレイアウト

export const row = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: space(3),
});

export const table = style({
  width: "100%",
  maxWidth: "36rem",
  borderCollapse: "collapse",
  fontSize: vars.fontSize.sm,
});

export const cell = style({
  paddingBlock: space(2),
  paddingInline: space(3),
  borderBottom: `1px solid ${vars.color.border}`,
  textAlign: "start",
});

export const actions = style([cell, { width: "1%", textAlign: "end" }]);

export const result = style({
  marginTop: space(4),
  fontFamily: vars.font.mono,
  fontSize: vars.fontSize.xs,
  color: vars.color.subtle,
});

// NOTE: ボタンを画面の下端に置き、メニューが上に開くことを確認する
export const bottom = style({ marginTop: "calc(100vh - 5rem)" });
