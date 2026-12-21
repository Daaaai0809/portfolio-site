import { globalStyle } from "@vanilla-extract/css";
import { reset } from "./reset.css";
import { vars } from "./vars.css";

// NOTE: ページ全体の既定 (背景・文字色・フォント)。reset と同じレイヤーに入れ、コンポーネント側で上書きできるようにする
globalStyle("body", {
  "@layer": {
    [reset]: {
      backgroundColor: vars.color.background,
      color: vars.color.foreground,
      fontFamily: vars.font.sans,
      lineHeight: vars.lineHeight.normal,
    },
  },
});
