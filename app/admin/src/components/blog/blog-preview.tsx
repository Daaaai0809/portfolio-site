import { extractLinkCardUrls } from "@portfolio/markdown";
import { Markdown } from "@portfolio/markdown/component";
import type { LinkCards } from "@portfolio/schema";
import { useEffect, useMemo, useState } from "react";
import type { IBlogApiClient } from "../../repositories/blog/blogApiClient";
import * as styles from "../../styles/blogs.css";
import { chunkUrls } from "./link-card-urls";

export type BlogPreviewProps = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  /** リンクカードの OGP の取得先 */
  api: Pick<IBlogApiClient, "linkCards">;
};

/**
 * 本文のプレビュー (公開サイトと同じ Markdown コンポーネントで描画する)
 *
 * 「URL だけの行」のリンクカードは OGP を取得して表示する。取得済みの URL は取り直さない。
 * API は 1 回に MAX_LINK_CARDS 件までのため、それを超える URL は分けて取得する (一部の失敗が残りに及ばない)。
 * 取得できなかった URL も、URL / ホスト名だけのリンクカードで表示する
 */
export const BlogPreview = ({ title, body, api }: BlogPreviewProps) => {
  const [linkCards, setLinkCards] = useState<LinkCards>({});
  const urls = useMemo(() => extractLinkCardUrls(body), [body]);

  useEffect(() => {
    const missing = urls.filter((url) => !(url in linkCards));
    if (missing.length === 0) return;
    let cancelled = false;
    for (const chunk of chunkUrls(missing)) {
      void api.linkCards(chunk).then((result) => {
        if (cancelled) return;
        // NOTE: 取得できなかった URL も記録し、表示のたびに取り直さない (URL だけのリンクカードで表示する)
        const fetched = result.ok ? result.data : {};
        setLinkCards((current) => ({
          ...current,
          ...Object.fromEntries(chunk.map((url) => [url, fetched[url] ?? { url }])),
        }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [urls, linkCards, api]);

  return (
    <article className={styles.preview} aria-label="本文のプレビュー">
      <h1 className={styles.previewTitle}>{title.trim() || "(タイトル未入力)"}</h1>
      {body.trim() ? (
        <Markdown source={body} linkCards={linkCards} />
      ) : (
        <p className={styles.previewEmpty}>本文を入力するとここに表示します。</p>
      )}
    </article>
  );
};
