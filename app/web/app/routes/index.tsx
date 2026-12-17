import { createRoute } from "honox/factory";
import { ProfileHero } from "../components/profile-hero/profile-hero";
import HomeScroll from "../islands/home-scroll";
import { PROFILE } from "../lib/profile";
import * as styles from "../styles/home.css";

const PROFILE_ID = "profile";
const CAREER_ID = "career";

/**
 * Home
 *
 * 上から プロフィール → 経歴 → ブログ → Product の順に並べる。
 * 経歴・ブログ・Product の中身は各 Issue (#24 / #64 / #65) で入れる
 */
export default createRoute((c) => {
  return c.render(
    <main>
      <title>{PROFILE.name}</title>
      <ProfileHero id={PROFILE_ID} />
      <section
        id={CAREER_ID}
        class={`${styles.section} ${styles.career}`}
        aria-labelledby="career-heading"
      >
        <h2 id="career-heading" class={styles.heading}>
          Career
        </h2>
      </section>
      <section id="blog" class={styles.section} aria-labelledby="blog-heading">
        <h2 id="blog-heading" class={styles.heading}>
          Blog
        </h2>
      </section>
      <section id="products" class={styles.section} aria-labelledby="products-heading">
        <h2 id="products-heading" class={styles.heading}>
          Products
        </h2>
      </section>
      <HomeScroll profileId={PROFILE_ID} careerId={CAREER_ID} />
    </main>,
  );
});
