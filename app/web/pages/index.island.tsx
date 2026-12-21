import "@portfolio/ui/styles";
import BlogCarousel from "../src/components/blog/blog-carousel/blog-carousel" with {
  island: "load",
};
import CareerTimeline from "../src/components/career/career-timeline/career-timeline" with {
  island: "load",
};
import HomeScroll from "../src/components/home/home-scroll/home-scroll" with { island: "load" };
import { ProfileHero } from "../src/components/profile/profile-hero/profile-hero";
import * as styles from "../src/styles/home.css";
import type { Props } from "./index.server";

const PROFILE_ID = "profile";
const CAREER_ID = "career";

/**
 * Home
 *
 * 上から プロフィール → 経歴 → ブログ → Product の順に並べる。
 * 経歴・ブログ・Product の中身は各 Issue (#24 / #64 / #65) で入れる
 */
export default function Home({ careers, blogs }: Props) {
  return (
    <main>
      <ProfileHero id={PROFILE_ID} />
      <div className={styles.sections}>
        <section id={CAREER_ID} className={styles.section} aria-labelledby="career-heading">
          <h2 id="career-heading" className={styles.heading}>
            Career
          </h2>
          {careers === null ? (
            <p className={styles.message}>経歴を読み込めませんでした</p>
          ) : careers.length === 0 ? (
            <p className={styles.message}>経歴はまだありません</p>
          ) : (
            <CareerTimeline items={careers} headingLevel={3} className={styles.timeline} />
          )}
        </section>
        <section id="blog" className={styles.section} aria-labelledby="blog-heading">
          <h2 id="blog-heading" className={styles.heading}>
            <a href="/blog" className={styles.headingLink}>
              Blog
            </a>
          </h2>
          {blogs === null ? (
            <p className={styles.message}>ブログを読み込めませんでした</p>
          ) : blogs.length === 0 ? (
            <p className={styles.message}>まだ記事がありません</p>
          ) : (
            <BlogCarousel items={blogs} className={styles.carousel} />
          )}
        </section>
        <section id="products" className={styles.section} aria-labelledby="products-heading">
          <h2 id="products-heading" className={styles.heading}>
            Product
          </h2>
        </section>
      </div>
      <HomeScroll profileId={PROFILE_ID} careerId={CAREER_ID} />
    </main>
  );
}
