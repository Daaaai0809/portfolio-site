import { ABOUT } from "../../../lib/profile";
import { calcAge, formatBirthDate } from "../../../lib/age";
import * as styles from "../../../styles/about-section.css";
import * as reveal from "../../../styles/reveal.css";

export type AboutSectionProps = {
  /** 現在の所属 (admin から編集する)。空・取得できなかったときは所属の行を表示しない */
  currentOrg: string;
  /** 年齢を求める日時。省略時は表示した時点 (Storybook・テストで固定するときに渡す) */
  now?: Date;
};

/**
 * Home の About (簡単なプロフィールと自己紹介)
 *
 * - 上にプロフィール (出身・生年月日と年齢・現在の所属)、下に自己紹介の文章 (左揃え) を置く
 * - 年齢は生年月日と表示した時点の日付 (日本時間) から求める
 * - 出身・生年月日・文章は ABOUT (src/lib/profile.ts) に固定で書いている。所属は DB から受け取る
 * - ブラウザ上の状態を持たないため、island にしなくてよい (年齢はサーバーで描画した時点の値になる)
 * - Home ではプロフィール・段落ごとに、画面内に入ったときに表示する (HomeReveal)
 * NOTE: 見出し (About) とセクションの枠はページ (pages/index.island.tsx) が持つ
 */
export const AboutSection = ({ currentOrg, now = new Date() }: AboutSectionProps) => {
  const age = calcAge(ABOUT.birthDate, now);
  return (
    <div className={styles.root}>
      <dl className={`${styles.profile} ${reveal.item}`}>
        <div className={styles.row}>
          <dt className={styles.term}>出身</dt>
          <dd className={styles.description}>{ABOUT.birthplace}</dd>
        </div>
        <div className={styles.row}>
          <dt className={styles.term}>生年月日</dt>
          <dd className={styles.description}>
            <time dateTime={ABOUT.birthDate}>{formatBirthDate(ABOUT.birthDate)}</time>生まれ ({age}
            歳)
          </dd>
        </div>
        {currentOrg ? (
          <div className={styles.row}>
            <dt className={styles.term}>所属</dt>
            <dd className={styles.description}>{currentOrg}</dd>
          </div>
        ) : null}
      </dl>
      <div className={styles.text}>
        {ABOUT.paragraphs.map((paragraph) => (
          <p key={paragraph} className={`${styles.paragraph} ${reveal.item}`}>
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
};
