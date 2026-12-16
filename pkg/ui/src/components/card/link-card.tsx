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
  /** ファビコンの URL */
  favicon?: string;
  /** 新しいタブで開く (既定: true) */
  newTab?: boolean;
  class?: string;
};

const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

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
  const host = hostOf(url);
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
            {favicon ? <img class={styles.favicon} src={favicon} alt="" loading="lazy" /> : null}
            {siteName || host}
          </span>
          {newTab ? <span class={visuallyHidden}>(新しいタブで開きます)</span> : null}
        </span>
        {/* NOTE: タイトル等の文字で内容がわかるため、画像は装飾として扱う */}
        {image ? <img class={styles.image} src={image} alt="" loading="lazy" /> : null}
      </a>
    </div>
  );
};
