import * as styles from "./image-card.css";

export type ImageCardProps = {
  /** クリックで移るページ */
  href: string;
  /** 画像内の下部に 1 行で表示する (はみ出す分は "..." で省略する) */
  title: string;
  /** 画像 (16:9 で切り抜いて表示する) の URL。未設定のときはプレースホルダを表示する */
  image?: string;
  className?: string;
};

const ImageIcon = () => (
  <svg
    className={styles.placeholderIcon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.75" />
    <path d="M21 16l-5-5-9 9" />
  </svg>
);

/**
 * 画像カード (16:9 の画像の下部にタイトルを重ねたリンク)
 *
 * - カード全体がリンク。読み上げではタイトルがリンクの名前になる (画像は装飾として扱う)
 * - 省略したタイトルは title 属性 (ツールチップ) で全文を確認できる
 */
export const ImageCard = ({ href, title, image, className }: ImageCardProps) => (
  <a href={href} className={[styles.card, className].filter(Boolean).join(" ")} title={title}>
    {image ? (
      <img className={styles.image} src={image} alt="" loading="lazy" />
    ) : (
      <span className={styles.placeholder}>
        <ImageIcon />
      </span>
    )}
    <span className={styles.caption}>
      <span className={styles.title}>{title}</span>
    </span>
  </a>
);
