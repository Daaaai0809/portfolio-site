import { visuallyHidden } from "../../styles/utilities.css";
import * as styles from "./link-card.css";

export type LinkCardProps = {
  url: string;
  /** OGP (og:title / <title>)。ない場合は URL を表示する */
  title?: string;
  /** OGP (og:description / meta description) */
  description?: string;
  /** OGP 画像 (og:image) の URL */
  image?: string;
  /** サイト名 (og:site_name)。ない場合はホスト名を表示する */
  siteName?: string;
  /** ファビコンの URL。省略時はサイトの /favicon.ico。読み込めないときは地球儀のアイコンを出す */
  favicon?: string;
  /** 新しいタブで開く (既定: true) */
  newTab?: boolean;
  class?: string;
};

const parseUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const GlobeIcon = () => (
  <svg
    class={styles.fallbackIcon}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.2"
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6.5" />
    <path d="M1.5 8h13M8 1.5c1.8 1.9 2.7 4 2.7 6.5S9.8 12.6 8 14.5C6.2 12.6 5.3 10.5 5.3 8S6.2 3.4 8 1.5Z" />
  </svg>
);

/**
 * リンクカード (URL のタイトル・説明・OGP 画像を表示する)
 *
 * NOTE: OGP は表示時に取得してキャッシュする方針 (取得処理と Markdown の「URL だけの行」からの変換は別 Issue)。
 *       このコンポーネントは取得済みの値を props で受け取り、取得できなかった項目は URL / ホスト名で代替する
 */
export const LinkCard = ({
  url,
  title,
  description,
  image,
  siteName,
  favicon,
  newTab = true,
  class: className,
}: LinkCardProps) => {
  const parsed = parseUrl(url);
  const host = parsed?.host ?? url;
  const faviconSrc = favicon ?? (parsed ? new URL("/favicon.ico", parsed).href : undefined);
  return (
    <div class={[styles.root, className].filter(Boolean).join(" ")}>
      <a
        class={styles.link}
        href={url}
        target={newTab ? "_blank" : undefined}
        rel={newTab ? "noopener noreferrer" : undefined}
      >
        <span class={styles.body}>
          <span class={styles.title}>{title || url}</span>
          {description ? <span class={styles.description}>{description}</span> : null}
          <span class={styles.site}>
            {/* NOTE: Markdown の本文 (サーバーで生成する HTML) でも使うため、JS を使わずに onerror の属性で切り替える */}
            {faviconSrc ? (
              <img
                class={styles.favicon}
                src={faviconSrc}
                alt=""
                loading="lazy"
                onerror="this.setAttribute('data-failed','')"
              />
            ) : null}
            <GlobeIcon />
            <span class={styles.siteName}>{siteName || host}</span>
          </span>
          {newTab ? <span class={visuallyHidden}>(新しいタブで開きます)</span> : null}
        </span>
        {/* NOTE: タイトル等の文字で内容がわかるため、画像は装飾として扱う */}
        {image ? <img class={styles.image} src={image} alt="" loading="lazy" /> : null}
      </a>
    </div>
  );
};
