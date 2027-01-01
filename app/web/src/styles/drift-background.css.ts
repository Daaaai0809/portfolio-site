import { style } from "@vanilla-extract/css";

/** 親要素 (position: relative) いっぱいに重ねる。装飾のため、操作を受け付けない */
export const root = style({
  position: "absolute",
  inset: 0,
  overflow: "hidden",
  pointerEvents: "none",
});

export const canvas = style({
  display: "block",
  width: "100%",
  height: "100%",
});
