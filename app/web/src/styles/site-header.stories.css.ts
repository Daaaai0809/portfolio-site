import { space, vars } from "@portfolio/ui/vars";
import { style } from "@vanilla-extract/css";

/** story でヘッダーの下に置くプロフィール風の背景 (1 画面分) */
export const hero = style({
  minHeight: "100svh",
  backgroundColor: vars.color.primary[950],
  backgroundImage: `linear-gradient(135deg, ${vars.color.primary[950]} 0%, ${vars.color.primary[800]} 50%, ${vars.color.primary[950]} 100%)`,
});

/** スクロールしたときにヘッダーの下を通るダミーの文章 */
export const body = style({
  display: "grid",
  gap: space(4),
  width: "min(100%, 64rem)",
  marginInline: "auto",
  paddingInline: space(6),
  paddingBlock: space(16),
  color: vars.color.foreground,
  backgroundColor: vars.color.background,
});

/** メインアイコン単体の story の大きさ */
export const logo = style({ height: space(12), color: vars.color.foreground });
