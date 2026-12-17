import { PROFILE } from "../../lib/profile";
import { SocialLinks } from "../social-links/social-links";
import * as styles from "./profile-hero.css";

export type ProfileHeroProps = {
  /** セクションの id (Home の自動スクロールの対象にする) */
  id?: string;
  /** 名前の見出しのレベル。Home の先頭に置くため既定は 1 */
  headingLevel?: 1 | 2;
  class?: string;
};

/**
 * Home のプロフィールセクション
 *
 * - 1 画面分の高さ (100svh) で、紫の背景の上に明るいカードを置く。カードの左に職種・名前・SNS のアイコンボタン、右にプロフィール画像
 * - 狭い画面 (40rem 以下) では画像を上、文字を下に縦に並べる
 * - 表示する値は PROFILE (app/lib/profile.ts) に固定で書いている
 */
export const ProfileHero = ({ id, headingLevel = 1, class: className }: ProfileHeroProps) => {
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      id={id}
      class={[styles.section, className].filter(Boolean).join(" ")}
      aria-label="プロフィール"
    >
      <div class={styles.card}>
        <div class={styles.text}>
          <p class={styles.role}>{PROFILE.role}</p>
          <Heading class={styles.name}>{PROFILE.name}</Heading>
          <SocialLinks links={PROFILE.links} />
        </div>
        <img
          class={styles.image}
          src={PROFILE.image}
          alt={`${PROFILE.name} のアイコン`}
          width={288}
          height={288}
        />
      </div>
    </section>
  );
};
