import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";
import { HEADER_SPACE } from "./site-header.css";

/** 1 画面分の高さのセクション。背景はベースカラーの紫のグラデーション (テーマによらず固定) */
export const section = style({
  position: "relative",
  display: "grid",
  // NOTE: カードの幅 (min(100%, 60rem)) を画面の幅で決めるため、列の幅を固定する (auto だと中身の幅に引っ張られてはみ出す)
  gridTemplateColumns: "minmax(0, 1fr)",
  placeItems: "center",
  minHeight: "100svh",
  paddingInline: space(6),
  // NOTE: 固定したヘッダーの下に重なるため、カードがヘッダーに隠れないよう上下にヘッダーの分の余白を取る (上下同じにして中央に置く)
  paddingBlock: HEADER_SPACE,
  // NOTE: 両端をベースカラー (950) にし、中央に少し明るい紫 (800) の斜めの帯を入れる
  backgroundColor: vars.color.primary[950],
  backgroundImage: `linear-gradient(135deg, ${vars.color.primary[950]} 0%, ${vars.color.primary[800]} 50%, ${vars.color.primary[950]} 100%)`,
  containerType: "inline-size",
});

/**
 * 背景の装飾の枠 (セクションいっぱいに重ねる)
 * NOTE: island は Void が要素で包むため、そのまま置くとグリッドの行が増えてカードが中央からずれる
 */
export const background = style({ position: "absolute", inset: 0, overflow: "hidden" });

/** 半透明のカード (左に文字、右に画像)。狭い画面では画像を上、文字を下に並べる */
export const card = style({
  // NOTE: 背景の装飾 (position: absolute) より手前に置く
  position: "relative",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gridTemplateAreas: '"text image"',
  alignItems: "center",
  gap: space(10),
  width: "min(100%, 60rem)",
  padding: space(10),
  // NOTE: ダークモードでもグラデーションの濃い部分 (950) とカードの境目がわかるよう、枠線を付ける
  border: `1px solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  // NOTE: 後ろを走る車が透けて見えるよう、半透明にする (文字が読める濃さにとどめる)
  backgroundColor: `color-mix(in oklab, ${vars.color.surface} 78%, transparent)`,
  boxShadow: vars.shadow.lg,
  "@container": {
    "(max-width: 40rem)": {
      gridTemplateColumns: "minmax(0, 1fr)",
      gridTemplateAreas: '"image" "text"',
      justifyItems: "center",
      gap: space(6),
      padding: space(6),
      textAlign: "center",
    },
  },
});

export const text = style({
  gridArea: "text",
  display: "grid",
  justifyItems: "start",
  gap: space(5),
  minWidth: 0,
  "@container": {
    "(max-width: 40rem)": { justifyItems: "center" },
  },
});

/** 職種 (枠線付きの小さなラベル) */
export const role = style({
  paddingInline: space(3),
  paddingBlock: space(1),
  border: `1px solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.full,
  fontSize: vars.fontSize.sm,
  color: vars.color.muted,
  letterSpacing: "0.04em",
});

export const name = style({
  fontSize: "clamp(2.25rem, 7cqi, 4rem)",
  fontWeight: vars.fontWeight.bold,
  letterSpacing: "-0.01em",
  lineHeight: vars.lineHeight.tight,
  color: vars.color.foreground,
  overflowWrap: "anywhere",
});

export const image = style({
  gridArea: "image",
  width: "clamp(10rem, 30cqi, 18rem)",
  aspectRatio: "1",
  objectFit: "cover",
  borderRadius: vars.radius.lg,
  border: `1px solid ${vars.color.border}`,
  backgroundColor: vars.color.background,
});
