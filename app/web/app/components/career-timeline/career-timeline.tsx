import { useCallback, useState } from "hono/jsx";
import { Card, CardBody, CardText, CardTitle } from "@portfolio/ui/components";
import * as styles from "./career-timeline.css";

/**
 * タイムラインに表示する経歴 1 件
 *
 * NOTE: 経歴のサービス層 (#22) がまだないため、careers テーブル (#21) の項目をもとに定義している。
 *       サービス層ができたら、その型に合わせる
 */
export type CareerTimelineItem = {
  id: string;
  /** アイコンの URL。未設定時はデフォルトのアイコンを表示する */
  icon?: string | null;
  /** 所属していた組織名 */
  organization: string;
  /** 組織内での部署・所属名 */
  department?: string | null;
  /** 概要 */
  summary?: string | null;
  /** 所属開始日 (YYYY-MM-DD) */
  startDate: string;
  /** 所属終了日 (YYYY-MM-DD)。未設定 = 現在所属中 */
  endDate?: string | null;
};

export type CareerTimelineProps = {
  /** 表示する経歴。渡された順 (経歴の sort_order) のまま並べる */
  items: CareerTimelineItem[];
  /** 組織名の見出しのレベル。ページの見出し構造に合わせる (既定: 3) */
  headingLevel?: 2 | 3 | 4;
  class?: string;
};

/** 所属開始日の年 (YYYY-MM-DD の先頭 4 文字) */
const yearOf = (date: string) => date.slice(0, 4);

const DefaultIcon = () => (
  <svg
    class={styles.defaultIcon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3" />
  </svg>
);

/**
 * 経歴のタイムライン
 *
 * - 経歴の各要素をカードで表示する。隣り合うカードの所属開始日の年が異なるときは、間に年の区切り (──── 2026 ────) を置く
 * - タイムラインが画面内に入ったときに、カードを上から順にフェードイン + 下から上へのアニメーションで表示する (それまでは非表示)
 *   - JS が動かない環境・prefers-reduced-motion: reduce では最初から表示する
 *
 * NOTE: 表示の開始 (IntersectionObserver) はブラウザ上で動くため、アプリでは island (app/islands/) から使う。
 *       内容は SSR の HTML に含まれる。Server Component から直接使うと、JS が動く環境では表示されないままになる
 */
export const CareerTimeline = ({
  items,
  headingLevel = 3,
  class: className,
}: CareerTimelineProps) => {
  const [revealed, setRevealed] = useState(false);

  // NOTE: 一度画面内に入ったら表示したままにするため、表示したら監視をやめる
  const observe = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={observe}
      class={[styles.root, className].filter(Boolean).join(" ")}
      data-revealed={revealed ? "" : undefined}
    >
      <ol class={styles.list}>
        {items.map((item, index) => {
          const year = yearOf(item.startDate);
          const previous = items[index - 1];
          const crossesYear = previous !== undefined && yearOf(previous.startDate) !== year;
          return (
            <li class={styles.item} style={`${styles.orderProperty}: ${index}`}>
              {crossesYear ? (
                <div class={styles.divider}>
                  <span>{year}</span>
                </div>
              ) : null}
              <Card>
                <CardBody>
                  <div class={styles.header}>
                    {item.icon ? (
                      <img class={styles.icon} src={item.icon} alt="" loading="lazy" />
                    ) : (
                      <DefaultIcon />
                    )}
                    <div class={styles.heading}>
                      <CardTitle level={headingLevel}>{item.organization}</CardTitle>
                      {item.department ? <p class={styles.department}>{item.department}</p> : null}
                    </div>
                  </div>
                  <p class={styles.period}>
                    <time datetime={item.startDate}>{item.startDate}</time>
                    {" ~ "}
                    {item.endDate ? <time datetime={item.endDate}>{item.endDate}</time> : "現在"}
                  </p>
                  {item.summary ? <CardText lines="none">{item.summary}</CardText> : null}
                </CardBody>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
