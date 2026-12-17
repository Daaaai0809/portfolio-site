import { style } from "@vanilla-extract/css";
import { space, vars } from "../../styles/tokens";

// NOTE: CareerTimeline の story 用のレイアウト

export const container = style({ maxWidth: "40rem" });

export const spacer = style({
  display: "grid",
  placeItems: "center",
  minHeight: "150vh",
  marginBottom: space(8),
  border: `1px dashed ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  fontSize: vars.fontSize.sm,
  color: vars.color.subtle,
});
