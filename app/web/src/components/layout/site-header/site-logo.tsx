import { vars } from "@portfolio/ui/vars";

const GRADIENT_ID = "site-logo-gradient";

export type SiteLogoProps = {
  className?: string;
};

/**
 * メインアイコン (「Daaaai0809 Portfolio」のロゴ)
 *
 * - 左に紫のグラデーションの「D」のマーク、右に「Daaaai0809」(太字) と「Portfolio」(細字) を並べる
 * - 文字の色は currentColor (ライト / ダークで切り替わる)。文字の幅は textLength で固定し、フォントによらず同じ大きさにする
 * - 装飾として扱う (名前はリンクの aria-label で伝える)
 * - NOTE: island のページのレイアウトは静的に描画され、フック (useId など) を使えないため、グラデーションの id は固定にする
 *         (ロゴはページに 1 つだけ置く)
 */
export const SiteLogo = ({ className }: SiteLogoProps) => (
  <svg
    className={className}
    viewBox="0 0 232 32"
    fill="none"
    aria-hidden="true"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0" style={{ stopColor: vars.color.primary[500] }} />
        <stop offset="1" style={{ stopColor: vars.color.primary[800] }} />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill={`url(#${GRADIENT_ID})`} />
    <path
      d="M11 8.5h4.5a7.5 7.5 0 0 1 0 15H11z"
      stroke="#fff"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <text
      x="42"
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
      x="156"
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
