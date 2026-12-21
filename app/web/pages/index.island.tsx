import "@portfolio/ui/styles";
import BlogCarousel from "../src/components/blog/blog-carousel/blog-carousel" with {
  island: "load",
};
import CareerTimeline from "../src/components/career/career-timeline/career-timeline" with {
  island: "load",
};
import ProductCarousel from "../src/components/product/product-carousel/product-carousel" with {
  island: "load",
};
import { AboutSection } from "../src/components/about/about-section/about-section";
import HomeScroll from "../src/components/home/home-scroll/home-scroll" with { island: "load" };
import { ProfileHero } from "../src/components/profile/profile-hero/profile-hero";
import * as styles from "../src/styles/home.css";
import type { Props } from "./index.server";

const PROFILE_ID = "profile";
const ABOUT_ID = "about";
const CAREER_ID = "career";

/**
 * Home
 *
 * 上から プロフィール → About → 経歴 → ブログ → Product の順に並べる。
 * 経歴・ブログ・Product の中身は各 Issue (#24 / #64 / #65) で入れる
 */
export default function Home({ currentOrg, careers, blogs, products }: Props) {
  return (
    <main className={styles.main}>
      <ProfileHero id={PROFILE_ID} />
      <div className={styles.sections}>
        <section id={ABOUT_ID} className={styles.section} aria-labelledby="about-heading">
          <h2 id="about-heading" className={styles.heading}>
            About
          </h2>
          <AboutSection currentOrg={currentOrg} />
        </section>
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
            Blog
          </h2>
          {blogs === null ? (
            <p className={styles.message}>ブログを読み込めませんでした</p>
          ) : blogs.length === 0 ? (
            <p className={styles.message}>まだ記事がありません</p>
          ) : (
            <BlogCarousel items={blogs} />
          )}
        </section>
        <section id="products" className={styles.section} aria-labelledby="products-heading">
          <h2 id="products-heading" className={styles.heading}>
            Product
          </h2>
          {products === null ? (
            <p className={styles.message}>Product を読み込めませんでした</p>
          ) : products.length === 0 ? (
            <p className={styles.message}>まだ Product がありません</p>
          ) : (
            <ProductCarousel items={products} />
          )}
        </section>
      </div>
      <HomeScroll profileId={PROFILE_ID} nextId={ABOUT_ID} />
    </main>
  );
}
