import type { Meta, StoryObj } from "@storybook/react-vite";
import { spacer } from "../../../styles/career-timeline.stories.css";
import * as styles from "../../../styles/home.css";
import * as reveal from "../../../styles/reveal.css";
import { AboutSection } from "../../about/about-section/about-section";
import { BlogCarousel } from "../../blog/blog-carousel/blog-carousel";
import { CareerTimeline } from "../../career/career-timeline/career-timeline";
import { ProductCarousel } from "../../product/product-carousel/product-carousel";
import HomeReveal from "./home-reveal";

const image = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#210033"/></svg>',
)}`;

const heading = `${styles.heading} ${reveal.item}`;

/**
 * Home の About 以下のセクションの表示アニメーション
 *
 * 下にスクロールすると、画面内に入ったもの (見出し・プロフィール・段落・カルーセル) から順に表示される。
 * 同時に画面内に入ったものは上から順に遅らせて表示する。経歴のカードは CareerTimeline のアニメーションで表示する。
 * prefers-reduced-motion: reduce・JS が動かない環境では最初から表示する。
 */
const meta = {
  title: "Home/HomeReveal",
  component: HomeReveal,
  parameters: { layout: "fullscreen" },
  args: { rootId: "sections" },
  render: (args) => (
    <main>
      <div className={spacer}>下にスクロールすると、画面内に入ったものから順に表示される</div>
      <div id={args.rootId} className={`${styles.sections} ${reveal.root}`}>
        <section className={styles.section}>
          <h2 className={heading}>About</h2>
          <AboutSection
            currentOrg="埼玉大学大学院 理工学研究科 数理電子情報専攻 M2"
            now={new Date("2026-12-21T12:00:00+09:00")}
          />
        </section>
        <section className={styles.section}>
          <h2 className={heading}>Career</h2>
          <CareerTimeline
            className={styles.timeline}
            items={["2026", "2025", "2024"].map((year) => ({
              id: year,
              iconUrl: "/images/default-icon.svg",
              organization: "Sample Inc.",
              department: "プロダクト開発部",
              summary: "Web アプリケーションの設計・開発を担当。",
              startDate: `${year}-04-01`,
              endDate: null,
            }))}
          />
        </section>
        <section className={styles.section}>
          <h2 className={heading}>Blog</h2>
          <div className={reveal.item}>
            <BlogCarousel
              items={["記事 1", "記事 2", "記事 3"].map((title) => ({ id: title, title, image }))}
            />
          </div>
        </section>
        <section className={styles.section}>
          <h2 className={heading}>Product</h2>
          <div className={reveal.item}>
            <ProductCarousel
              items={["Product 1", "Product 2", "Product 3"].map((title) => ({
                id: title,
                title,
                thumbnailUrl: image,
              }))}
            />
          </div>
        </section>
      </div>
      <HomeReveal {...args} />
    </main>
  ),
} satisfies Meta<typeof HomeReveal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "スクロールで表示" };
