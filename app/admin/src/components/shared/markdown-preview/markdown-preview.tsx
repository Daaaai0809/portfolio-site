import { extractLinkCardUrls } from "@portfolio/markdown";
import { Markdown } from "@portfolio/markdown/component";
import type { LinkCards } from "@portfolio/schema";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ILinkCardApiClient } from "../../../repositories/linkCardApiClient";
import * as styles from "../../../styles/contents.css";
import { chunkUrls } from "./link-card-urls";

export type MarkdownPreviewProps = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  /** 読み上げ用の名前 */
  label: string;
  /** 本文が空のときの表示 */
  emptyMessage: string;
  /** リンクカードの OGP の取得先 */
  api: ILinkCardApiClient;
};

/**
 * Markdown のプレビュー (公開サイトと同じ Markdown コンポーネントで描画する)
 *
 * 「URL だけの行」のリンクカードは OGP を取得して表示する。取得済みの URL は取り直さない。
 * API は 1 回に MAX_LINK_CARDS 件までのため、それを超える URL は分けて取得する (一部の失敗が残りに及ばない)。
 * 取得できなかった URL も、URL / ホスト名だけのリンクカードで表示する
 */
export const MarkdownPreview = ({
  title,
  body,
  label,
  emptyMessage,
  api,
}: MarkdownPreviewProps) => {
  const [linkCards, setLinkCards] = useState<LinkCards>({});
  const urls = useMemo(() => extractLinkCardUrls(body), [body]);

  /** 取得を始めた URL (取得中を含む)。取得中の URL を重ねて取得しないため、状態とは別に持つ */
  const requested = useRef(new Set<string>());
  /** 表示中か (外れた後の応答は捨てる) */
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const missing = urls.filter((url) => !requested.current.has(url));
    if (missing.length === 0) return;
    for (const url of missing) requested.current.add(url);
    // NOTE: 本文が変わっても取得中のまとまりは取り消さない (取得した結果は URL ごとに使い回せるため)
    for (const chunk of chunkUrls(missing)) {
      void api.linkCards(chunk).then((result) => {
        if (!mounted.current) return;
        // NOTE: 取得できなかった URL も記録し、表示のたびに取り直さない (URL だけのリンクカードで表示する)
        const fetched = result.ok ? result.data : {};
        setLinkCards((current) => ({
          ...current,
          ...Object.fromEntries(chunk.map((url) => [url, fetched[url] ?? { url }])),
        }));
      });
    }
  }, [urls, api]);

  return (
    <article className={styles.preview} aria-label={label}>
      <h1 className={styles.previewTitle}>{title.trim() || "(タイトル未入力)"}</h1>
      {body.trim() ? (
        <Markdown source={body} linkCards={linkCards} />
      ) : (
        <p className={styles.previewEmpty}>{emptyMessage}</p>
      )}
    </article>
  );
};
