import { describe, expect, test } from "bun:test";
import { ogMeta } from "./og-meta";
import { PAGE_OGP, pageHead } from "./page-ogp";

const contentOf = (meta: ReturnType<typeof ogMeta>, key: string) =>
  meta.find((m) => ("property" in m ? m.property : m.name) === key)?.content;

describe("pageHead", () => {
  test("検索条件のクエリによらず固定の OGP になり、画像は絶対 URL になる", () => {
    const { title, meta } = pageHead("blog", "https://example.com/blog?q=void&page=2");
    expect(title).toBe("Blog | Daaaai0809");
    expect(contentOf(meta, "og:type")).toBe("website");
    expect(contentOf(meta, "og:title")).toBe("Blog | Daaaai0809");
    expect(contentOf(meta, "og:description")).toBe("Daaaai0809 が書いたブログ記事の一覧です。");
    expect(contentOf(meta, "og:url")).toBe("https://example.com/blog");
    expect(contentOf(meta, "og:image")).toMatch(
      /^https:\/\/example\.com\/images\/og\/blog\.png\?v=\d+$/,
    );
  });

  test("ページごとの画像 (1200×630 の PNG) が public にある", async () => {
    for (const page of Object.keys(PAGE_OGP)) {
      const file = Bun.file(new URL(`../../public/images/og/${page}.png`, import.meta.url));
      const header = new DataView(await file.slice(0, 24).arrayBuffer());
      expect([header.getUint32(16), header.getUint32(20)]).toEqual([1200, 630]);
    }
  });
});

describe("ogMeta", () => {
  test("説明が空なら og:description を出さない", () => {
    const meta = ogMeta({
      type: "article",
      title: "タイトル",
      description: "",
      pageUrl: "https://example.com/products/1",
      imagePath: "/products/1/og.png?v=1",
    });
    expect(contentOf(meta, "og:description")).toBeUndefined();
  });
});
