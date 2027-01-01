import type { ReactNode } from "react";
import { PROFILE } from "../../../lib/profile";
import * as styles from "../../../styles/profile-hero.css";
import { SocialLinks } from "../social-links/social-links";

export type ProfileHeroProps = {
  /** セクションの id (Home の自動スクロールの対象にする) */
  id?: string;
  /** 名前の見出しのレベル。Home の先頭に置くため既定は 1 */
  headingLevel?: 1 | 2;
  /** 紫の背景とカードの間に重ねる装飾 (DriftBackground)。island として渡せるよう、ページから受け取る */
  background?: ReactNode;
  className?: string;
};

/**
 * Home のプロフィールセクション
 *
 * - 1 画面分の高さ (100svh) で、紫の背景の上に半透明のカードを置く。カードの左に職種・名前・SNS のアイコンボタン、右にプロフィール画像
 * - 狭い画面 (40rem 以下) では画像を上、文字を下に縦に並べる
 * - 表示する値は PROFILE (src/lib/profile.ts) に固定で書いている。ブラウザ上の状態を持たないため、island にしなくてよい
 */
export const ProfileHero = ({ id, headingLevel = 1, background, className }: ProfileHeroProps) => {
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      id={id}
      className={[styles.section, className].filter(Boolean).join(" ")}
      aria-label="プロフィール"
    >
      {background && <div className={styles.background}>{background}</div>}
      <div className={styles.card}>
        <div className={styles.text}>
          <p className={styles.role}>{PROFILE.role}</p>
          <Heading className={styles.name}>{PROFILE.name}</Heading>
          <SocialLinks links={PROFILE.links} />
        </div>
        <img
          className={styles.image}
          src={PROFILE.image}
          alt={`${PROFILE.name} のアイコン`}
          width={288}
          height={288}
        />
      </div>
    </section>
  );
};
