import { createVar, style } from "@vanilla-extract/css";
import { recipe } from "@vanilla-extract/recipes";
import { springEasing } from "../../styles/easing";
import { space, vars } from "../../styles/tokens";

/** 各要素の位置 (中央が 0、左が負・右が正)。carousel.tsx で要素ごとに style 属性で渡す */
export const offsetProperty = "--carousel-offset";

/** 中央の要素の最大幅 (size)。root で size ごとに設定する */
const slideMaxWidth = createVar();
// NOTE: 中央の要素の幅。size の最大幅か、表示領域の 80% の狭い方。
//       表示領域 (親の幅) の残りの左右に前後の要素を見せるため、親が広いほど前後の要素が大きく見える
const slideWidth = `min(${slideMaxWidth}, 80%)`;
// NOTE: 前後の要素は少し小さく・薄くして、中央の要素を目立たせる
const sideScale = 0.92;
const slideGap = space(3);

/**
 * 全体は親の幅いっぱいに広げ、size で中央の要素の最大幅を指定する。親の幅が狭いときは中央の要素も縮む
 * NOTE: 全体の幅は中央の要素の 2.5 倍までにする。それより広いと、前後の要素の外側 (見せない 2 つ先の要素の位置) に空きが見えるため
 */
export const root = recipe({
  base: {
    display: "grid",
    gap: space(3),
    width: "100%",
    maxWidth: `calc(${slideMaxWidth} * 2.5)`,
    minWidth: 0,
    marginInline: "auto",
  },
  variants: {
    size: {
      sm: { vars: { [slideMaxWidth]: "32rem" } },
      md: { vars: { [slideMaxWidth]: "40rem" } },
      lg: { vars: { [slideMaxWidth]: "48rem" } },
    },
  },
  defaultVariants: { size: "md" },
});

export const viewport = style({
  position: "relative",
  overflow: "hidden",
  // NOTE: 中の要素の影・フォーカスの枠が切れないよう、上下に余白を取る
  paddingBlock: space(2),
});

// NOTE: 前後の要素は表示領域の端で切れるため、左右の端に向かって透明にし、背景に馴染ませる。
//       透明になり始めるのは前後の要素の内側の端 (中央の要素の端から間隔の分だけ外側) から。
//       % は表示領域の幅に対する割合のため、親の幅が変わると透明にする位置も合わせて変わる
const fadeEnd = `calc((100% - ${slideWidth}) / 2 - ${slideGap})`;
const fadeMask = `linear-gradient(to right, transparent, #000 ${fadeEnd}, #000 calc(100% - ${fadeEnd}), transparent)`;

export const track = style({
  display: "grid",
  maskImage: fadeMask,
  WebkitMaskImage: fadeMask,
});

export const slide = style({
  // NOTE: すべての要素を同じセルに重ね、位置は transform で横にずらす (高さはいちばん高い要素に揃う)
  gridArea: "1 / 1",
  justifySelf: "center",
  width: slideWidth,
  minWidth: 0,
  // NOTE: 1 つ分の移動量は「中央の要素の幅の半分 + 縮めた前後の要素の幅の半分 + 間隔」。
  //       translateX の % は縮める前の要素の幅に対する割合
  transform: `translateX(calc(var(${offsetProperty}) * (${((1 + sideScale) * 50).toFixed(2)}% + ${slideGap}))) scale(${sideScale})`,
  opacity: 0.55,
  // NOTE: visibility も遷移させ、見えなくなる位置 (data-far) へ流れ出る間も表示しておく
  transition: `transform 500ms ${springEasing}, opacity 300ms ease-out, visibility 500ms`,
  selectors: {
    // NOTE: 中央にある (位置が 0 の) 要素だけを大きく表示する。現在の要素かどうかでは切り替えない。
    //       回り込んで入ってくる要素は、現在の要素になってもいったん置き直した位置 (中央の外) にあり、そこから動かすため
    "&[data-center]": {
      transform: "translateX(0) scale(1)",
      opacity: 1,
    },
    // NOTE: 反対側へ回り込む要素は、置き直すときだけ動かさない
    "&[data-instant]": { transition: "none" },
    // NOTE: 中央から 2 つ以上離れた要素は見えないため、読み込み・描画を抑える
    "&[data-far]": { visibility: "hidden" },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": { transition: "none" },
  },
});

export const arrow = style({
  position: "absolute",
  top: "50%",
  zIndex: 1,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: space(10),
  height: space(10),
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.full,
  backgroundColor: vars.color.background,
  color: vars.color.foreground,
  boxShadow: vars.shadow.md,
  cursor: "pointer",
  transform: "translateY(-50%)",
  transitionProperty: "background-color, border-color",
  transitionDuration: "150ms",
  selectors: {
    "&:hover": { backgroundColor: vars.color.surfaceHover, borderColor: vars.color.borderStrong },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "2px" },
  },
});

export const prev = style({ insetInlineStart: space(2) });

export const next = style({ insetInlineEnd: space(2) });

export const indicators = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: space(1),
});

/** ラジオボタン風のドット。押せる範囲は 24px 四方 (WCAG 2.5.8) にし、見た目の円は ::before で描く */
export const dot = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: space(6),
  height: space(6),
  borderRadius: vars.radius.full,
  cursor: "pointer",
  selectors: {
    "&::before": {
      content: '""',
      boxSizing: "border-box",
      width: 14,
      height: 14,
      border: `2px solid ${vars.color.placeholder}`,
      borderRadius: vars.radius.full,
      // NOTE: 現在の要素は、ラジオボタンの選択状態のように枠の内側を塗る
      backgroundClip: "content-box",
      padding: 2,
      transitionProperty: "border-color, background-color",
      transitionDuration: "150ms",
    },
    "&:hover::before": { borderColor: vars.color.muted },
    "&[aria-current='true']::before": {
      borderColor: vars.color.link,
      backgroundColor: vars.color.link,
    },
    "&:focus-visible": { outline: `2px solid ${vars.color.ring}`, outlineOffset: "1px" },
  },
});
