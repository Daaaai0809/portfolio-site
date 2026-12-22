import { useEffect } from "react";
import * as styles from "../../../styles/reveal.css";

export type HomeRevealProps = {
  /** 表示を切り替える範囲 (styles/reveal.css の root を付けた要素) の id */
  rootId: string;
};

/**
 * Home のセクションの中身を、画面内に入ったときに上から順に表示する (画面には何も表示しない)
 *
 * - 範囲の中の reveal.css の item を 1 つずつ監視し、画面内に入ったものをフェードイン + 下から上へのアニメーションで表示する
 * - 同時に画面内に入ったものは、上から順に少しずつ遅らせて表示する
 * - 一度表示したものは、画面外に出ても表示したままにする
 * - 経歴のカードは CareerTimeline が自分で表示を切り替えるため、対象に含めない
 *
 * NOTE: セクションはサーバーで描画した静的な HTML (hydrate されない) のため、HomeScroll と同じく DOM を直接扱う。
 *       Home のページから island (`with { island: "load" }`) として使う
 */
export default function HomeReveal({ rootId }: HomeRevealProps) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;

    const reveal = (element: HTMLElement, order: number) => {
      element.style.setProperty(styles.orderProperty, String(order));
      element.dataset.revealed = "";
    };

    const observer = new IntersectionObserver(
      (entries) => {
        // NOTE: entries は監視を始めた順 (= 上から順) に並ぶ
        const entered = entries.filter((entry) => entry.isIntersecting);
        for (const [order, { target }] of entered.entries()) {
          reveal(target as HTMLElement, order);
          observer.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    for (const element of root.querySelectorAll<HTMLElement>(`.${styles.item}`)) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [rootId]);

  return null;
}
