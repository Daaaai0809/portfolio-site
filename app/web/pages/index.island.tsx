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
import HomeReveal from "../src/components/home/home-reveal/home-reveal" with { island: "load" };
import HomeScroll from "../src/components/home/home-scroll/home-scroll" with { island: "load" };
import DriftBackground from "../src/components/profile/drift-background/drift-background" with {
  island: "load",
};
import { ProfileHero } from "../src/components/profile/profile-hero/profile-hero";
import * as styles from "../src/styles/home.css";
import * as reveal from "../src/styles/reveal.css";
import type { Props } from "./index.server";

const SECTIONS_ID = "sections";
const PROFILE_ID = "profile";
const ABOUT_ID = "about";
const CAREER_ID = "career";

/**
 * Home
 *
 * 上から プロフィール → About → 経歴 → ブログ → Product の順に並べる。
 * About 以下のセクションは、画面内に入ったものから順にアニメーションで表示する (HomeReveal。経歴のカードは CareerTimeline)。
 * 経歴・ブログ・Product の中身は各 Issue (#24 / #64 / #65) で入れる
 */
export default function Home({ currentOrg, careers, blogs, products }: Props) {
  return (
    <main className={styles.main}>
      <ProfileHero id={PROFILE_ID} background={<DriftBackground />} />
      <div id={SECTIONS_ID} className={`${styles.sections} ${reveal.root}`}>
        <section id={ABOUT_ID} className={styles.section} aria-labelledby="about-heading">
          <h2 id="about-heading" className={`${styles.heading} ${reveal.item}`}>
            About
          </h2>
          <AboutSection currentOrg={currentOrg} />
        </section>
        <section id={CAREER_ID} className={styles.section} aria-labelledby="career-heading">
          <h2 id="career-heading" className={`${styles.heading} ${reveal.item}`}>
            Career
          </h2>
          {careers === null ? (
            <p className={`${styles.message} ${reveal.item}`}>経歴を読み込めませんでした</p>
          ) : careers.length === 0 ? (
            <p className={`${styles.message} ${reveal.item}`}>経歴はまだありません</p>
          ) : (
            <CareerTimeline items={careers} headingLevel={3} className={styles.timeline} />
          )}
        </section>
        <section id="blog" className={styles.section} aria-labelledby="blog-heading">
          <h2 id="blog-heading" className={`${styles.heading} ${reveal.item}`}>
            Blog
          </h2>
          {blogs === null ? (
            <p className={`${styles.message} ${reveal.item}`}>ブログを読み込めませんでした</p>
          ) : blogs.length === 0 ? (
            <p className={`${styles.message} ${reveal.item}`}>まだ記事がありません</p>
          ) : (
            <div className={reveal.item}>
              <BlogCarousel items={blogs} />
            </div>
          )}
        </section>
        <section id="products" className={styles.section} aria-labelledby="products-heading">
          <h2 id="products-heading" className={`${styles.heading} ${reveal.item}`}>
            Product
          </h2>
          {products === null ? (
            <p className={`${styles.message} ${reveal.item}`}>Product を読み込めませんでした</p>
          ) : products.length === 0 ? (
            <p className={`${styles.message} ${reveal.item}`}>まだ Product がありません</p>
          ) : (
            <div className={reveal.item}>
              <ProductCarousel items={products} />
            </div>
          )}
        </section>
      </div>
      <HomeReveal rootId={SECTIONS_ID} />
      <HomeScroll profileId={PROFILE_ID} nextId={ABOUT_ID} />
    </main>
  );
}
