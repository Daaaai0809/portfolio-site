import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

export const card = style({ height: "100%" });

/** サムネイル (16:9)。未設定のときはベースカラーのグラデーションに画像のアイコンを出す */
export const placeholder = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  aspectRatio: "16 / 9",
  backgroundImage: `linear-gradient(135deg, ${vars.color.primary[700]}, ${vars.color.primary[950]})`,
  color: vars.color.primary[300],
});

export const placeholderIcon = style({ width: "18%", height: "auto" });

export const body = style({
  display: "grid",
  alignContent: "start",
  gap: space(3),
});
