import { vars } from "@portfolio/ui/vars";

export type SiteLogoProps = {
  className?: string;
};

/**
 * メインアイコン (「Daaaai0809 Portfolio」のロゴ)
 *
 * - 「Daaaai0809」(太字) と「Portfolio」(細字) を並べた文字のロゴ
 * - 文字の色は currentColor (ライト / ダークで切り替わる)。文字の幅は textLength で固定し、フォントによらず同じ大きさにする
 * - 装飾として扱う (名前はリンクの aria-label で伝える)
 */
export const SiteLogo = ({ className }: SiteLogoProps) => (
  <svg
    className={className}
    viewBox="0 0 190 32"
    fill="none"
    aria-hidden="true"
    xmlns="http://www.w3.org/2000/svg"
  >
    <text
      x="0"
      y="22.5"
      fill="currentColor"
      fontSize="18"
      fontWeight="700"
      textLength="108"
      lengthAdjust="spacingAndGlyphs"
      style={{ fontFamily: vars.font.sans }}
    >
      Daaaai0809
    </text>
    <text
      x="114"
      y="22.5"
      fill="currentColor"
      fillOpacity="0.7"
      fontSize="18"
      fontWeight="400"
      textLength="76"
      lengthAdjust="spacingAndGlyphs"
      style={{ fontFamily: vars.font.sans }}
    >
      Portfolio
    </text>
  </svg>
);
