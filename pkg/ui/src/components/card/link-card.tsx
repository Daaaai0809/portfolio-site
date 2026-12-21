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
  /**
   * ファビコンの URL。省略時はサイトの /favicon.ico。null のときは地球儀のアイコンを出す
   * 読み込めないときも地球儀のアイコンを出す
   *
   * NOTE: 読み込めないときの切り替えは onError (ブラウザ上の JS) で行うため、サーバーだけで描画するページでは効かない。
   *       そのため、サーバーで描画する側 (OGP を取得する web) では読み込めることを確認した URL を渡し、
   *       読み込めるものがなければ null を渡すこと (省略すると、確認していない /favicon.ico を使ってしまう)
   */
  favicon?: string | null;
  /** 新しいタブで開く (既定: true) */
  newTab?: boolean;
  className?: string;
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
    className={styles.fallbackIcon}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.2"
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
  className,
}: LinkCardProps) => {
  const parsed = parseUrl(url);
  const host = parsed?.host ?? url;
  const faviconSrc =
    favicon === null
      ? undefined
      : (favicon ?? (parsed ? new URL("/favicon.ico", parsed).href : undefined));
  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <a
        className={styles.link}
        href={url}
        target={newTab ? "_blank" : undefined}
        rel={newTab ? "noopener noreferrer" : undefined}
      >
        <span className={styles.body}>
          <span className={styles.title}>{title || url}</span>
          {description ? <span className={styles.description}>{description}</span> : null}
          <span className={styles.site}>
            {/* NOTE: 読み込めなかったときは data-failed を付け、CSS で地球儀のアイコンに切り替える */}
            {faviconSrc ? (
              <img
                className={styles.favicon}
                src={faviconSrc}
                alt=""
                loading="lazy"
                onError={(event) => event.currentTarget.setAttribute("data-failed", "")}
              />
            ) : null}
            <GlobeIcon />
            <span className={styles.siteName}>{siteName || host}</span>
          </span>
          {newTab ? <span className={visuallyHidden}>(新しいタブで開きます)</span> : null}
        </span>
        {/* NOTE: タイトル等の文字で内容がわかるため、画像は装飾として扱う */}
        {image ? <img className={styles.image} src={image} alt="" loading="lazy" /> : null}
      </a>
    </div>
  );
};
