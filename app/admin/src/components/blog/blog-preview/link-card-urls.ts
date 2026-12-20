import { MAX_LINK_CARDS } from "@portfolio/schema";

/** リンクカードの URL を API の 1 回の上限 (MAX_LINK_CARDS) ごとに分ける */
export const chunkUrls = (urls: readonly string[], size = MAX_LINK_CARDS): string[][] =>
  Array.from({ length: Math.ceil(urls.length / size) }, (_, index) =>
    urls.slice(index * size, (index + 1) * size),
  );
