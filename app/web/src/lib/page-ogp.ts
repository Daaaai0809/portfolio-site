import { ogMeta } from "./og-meta";
import { PROFILE } from "./profile";

/** 固定の OGP 画像の中央に描くタイトル */
export const FIXED_OG_IMAGE_TITLE = `${PROFILE.name} Portfolio`;

/**
 * 固定の OGP 画像の版
 * NOTE: 画像を差し替えたら上げる (画像の URL を変え、SNS などに残った古い画像を使わせないため)
 */
const FIXED_OG_IMAGE_VERSION = 1;

/**
 * 固定の OGP を表示するページ (Home / Blog 一覧 / Product 一覧) の内容
 *
 * NOTE: 画像は public/images/og/<キー>.png の静的なファイル。dev サーバーの /dev/og で生成した画像を保存する
 */
export const PAGE_OGP = {
  home: {
    /** 画像の右下の表記 */
    label: "Home",
    title: PROFILE.name,
    description: `${PROFILE.name} のポートフォリオサイトです。経歴やブログ、開発した Product を紹介しています。`,
  },
  blog: {
    label: "Blog",
    title: `Blog | ${PROFILE.name}`,
    description: `${PROFILE.name} が書いたブログ記事の一覧です。`,
  },
  products: {
    label: "Product",
    title: `Product | ${PROFILE.name}`,
    description: `${PROFILE.name} が開発した Product の一覧です。`,
  },
} as const;

/** 固定の OGP を表示するページの head (title と OGP の meta) */
export const pageHead = (page: keyof typeof PAGE_OGP, pageUrl: string) => {
  const { title, description } = PAGE_OGP[page];
  return {
    title,
    meta: ogMeta({
      type: "website",
      title,
      description,
      pageUrl,
      imagePath: `/images/og/${page}.png?v=${FIXED_OG_IMAGE_VERSION}`,
    }),
  };
};
