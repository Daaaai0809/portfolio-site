import { Card, CardBody, CardText, CardTitle } from "@portfolio/ui/components";
import { type CSSProperties, useCallback, useState } from "react";
import * as styles from "../../../styles/career-timeline.css";
import { withYearDividers } from "./timeline";

/**
 * タイムラインに表示する経歴 1 件
 *
 * NOTE: 経歴の Usecase の Output (usecase/career の CareerOutput) のうち、表示に使う項目に合わせている。
 *       コンポーネントは Usecase を import しない。island の props として渡せるよう、プレーンな値 (文字列・null) だけにする
 */
export type CareerTimelineItem = {
  id: string;
  /** アイコンの配信 URL (未設定の経歴はデフォルトのアイコンの URL) */
  iconUrl: string;
  /** 所属していた組織名 */
  organization: string;
  /** 組織内での部署・所属名 */
  department: string | null;
  /** 概要 */
  summary: string | null;
  /** 所属開始日 (YYYY-MM-DD) */
  startDate: string;
  /** 所属終了日 (YYYY-MM-DD)。null = 現在所属中 */
  endDate: string | null;
};

export type CareerTimelineProps = {
  /** 表示する経歴。渡された順 (経歴の sortOrder) のまま並べる */
  items: CareerTimelineItem[];
  /** 組織名の見出しのレベル。ページの見出し構造に合わせる (既定: 3) */
  headingLevel?: 2 | 3 | 4;
  className?: string;
};

/**
 * 経歴のタイムライン
 *
 * - 経歴の各要素をカードで表示する。隣り合うカードの所属開始日の年が異なるときは、間に年の区切り (──── 2026 ────) を置く
 * - タイムラインが画面内に入ったときに、カードを上から順にフェードイン + 下から上へのアニメーションで表示する (それまでは非表示)
 *   - JS が動かない環境・prefers-reduced-motion: reduce では最初から表示する
 *
 * NOTE: 表示の開始 (IntersectionObserver) はブラウザ上で動くため、web では island (`with { island: "load" }`) から使う。
 *       内容は SSR の HTML に含まれる。island 以外から使うと、JS が動く環境では表示されないままになる
 */
export const CareerTimeline = ({ items, headingLevel = 3, className }: CareerTimelineProps) => {
  const [revealed, setRevealed] = useState(false);

  // NOTE: 一度画面内に入ったら表示したままにするため、表示したら監視をやめる
  const observe = useCallback((element: HTMLDivElement | null) => {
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
      className={[styles.root, className].filter(Boolean).join(" ")}
      data-revealed={revealed ? "" : undefined}
    >
      <ol className={styles.list}>
        {withYearDividers(items).map(({ item, dividerYear }, index) => (
          <li
            key={item.id}
            className={styles.item}
            style={{ [styles.orderProperty]: String(index) } as CSSProperties}
          >
            {dividerYear !== null ? (
              <div className={styles.divider}>
                <span>{dividerYear}</span>
              </div>
            ) : null}
            <Card>
              <CardBody>
                <div className={styles.header}>
                  <img className={styles.icon} src={item.iconUrl} alt="" loading="lazy" />
                  <div className={styles.heading}>
                    <CardTitle level={headingLevel}>{item.organization}</CardTitle>
                    {item.department ? (
                      <p className={styles.department}>{item.department}</p>
                    ) : null}
                  </div>
                </div>
                <p className={styles.period}>
                  <time dateTime={item.startDate}>{item.startDate}</time>
                  {" ~ "}
                  {item.endDate ? <time dateTime={item.endDate}>{item.endDate}</time> : "現在"}
                </p>
                {item.summary ? <CardText lines="none">{item.summary}</CardText> : null}
              </CardBody>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
};

// NOTE: island (`with { island: "load" }`) として import するときは default export を使う
export default CareerTimeline;
