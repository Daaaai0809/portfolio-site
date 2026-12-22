/** ページの OGP */
export type OgMetaInput = {
  type: "website" | "article";
  title: string;
  /** 説明。空なら og:description を出さない */
  description?: string;
  /** 表示しているページの URL。クエリは og:url に含めない */
  pageUrl: string;
  /** 画像のパス (絶対 URL にして出す)。大きさは 1200×630 */
  imagePath: string;
};

/** OGP の meta を組み立てる (各ページの head から使う) */
export const ogMeta = ({ type, title, description, pageUrl, imagePath }: OgMetaInput) => {
  const { origin, pathname } = new URL(pageUrl);
  return [
    { property: "og:type", content: type },
    { property: "og:title", content: title },
    ...(description ? [{ property: "og:description", content: description }] : []),
    { property: "og:url", content: origin + pathname },
    { property: "og:image", content: new URL(imagePath, origin).href },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
};
