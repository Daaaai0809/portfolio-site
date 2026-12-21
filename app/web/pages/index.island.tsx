import "@portfolio/ui/styles";
import HomeScroll from "../src/components/home/home-scroll/home-scroll" with { island: "load" };
import { ProfileHero } from "../src/components/profile/profile-hero/profile-hero";
import * as styles from "../src/styles/home.css";

const PROFILE_ID = "profile";
const CAREER_ID = "career";

/**
 * Home
 *
 * 上から プロフィール → 経歴 → ブログ → Product の順に並べる。
 * 経歴・ブログ・Product の中身は各 Issue (#24 / #64 / #65) で入れる
 */
export default function Home() {
  return (
    <main>
      <ProfileHero id={PROFILE_ID} />
      <section
        id={CAREER_ID}
        className={`${styles.section} ${styles.career}`}
        aria-labelledby="career-heading"
      >
        <h2 id="career-heading" className={styles.heading}>
          Career
        </h2>
      </section>
      <section id="blog" className={styles.section} aria-labelledby="blog-heading">
        <h2 id="blog-heading" className={styles.heading}>
          Blog
        </h2>
      </section>
      <section id="products" className={styles.section} aria-labelledby="products-heading">
        <h2 id="products-heading" className={styles.heading}>
          Products
        </h2>
      </section>
      <HomeScroll profileId={PROFILE_ID} careerId={CAREER_ID} />
    </main>
  );
}
