import { space } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

/** アイコンの切り替えにかける時間 */
const DURATION = "400ms";
/** 少し行き過ぎてから戻る動き (回転・拡大に使う) */
const EASING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

/** 太陽・月のアイコンを重ねて置く枠 (トグルのラベル) */
export const iconBox = style({
  display: "grid",
  placeItems: "center",
  width: space(4),
  height: space(4),
});

/** トグルの状態 (ON = Dark) に応じて、アイコンを回転・縮小・フェードで入れ替える */
const icon = style({
  gridArea: "1 / 1",
  display: "block",
  width: "100%",
  height: "100%",
  transitionProperty: "transform, opacity",
  transitionDuration: DURATION,
  transitionTimingFunction: `${EASING}, ease-out`,
  "@media": {
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});

/** 太陽 (OFF = Light のときに表示する) */
export const sun = style([
  icon,
  {
    transform: "rotate(0deg) scale(1)",
    opacity: 1,
    selectors: {
      // NOTE: ON にすると、回りながら縮んで消える
      "label:has(input:checked) &": { transform: "rotate(90deg) scale(0)", opacity: 0 },
    },
  },
]);

/** 月 (ON = Dark のときに表示する) */
export const moon = style([
  icon,
  {
    transform: "rotate(-90deg) scale(0)",
    opacity: 0,
    selectors: {
      // NOTE: ON にすると、逆向きに回りながら現れる
      "label:has(input:checked) &": { transform: "rotate(0deg) scale(1)", opacity: 1 },
    },
  },
]);

/** 見た目では隠し、スクリーンリーダーには読ませる (トグルのラベルの文字) */
export const visuallyHidden = style({
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
});
