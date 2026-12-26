import { describe, expect, test } from "bun:test";
import { extractBodyMediaKeys, findRemovedMediaKeys } from "./bodyMedia";

const uuid = (n: number) => `0193b2c4-0000-7000-8000-${String(n).padStart(12, "0")}`;
const url = (key: string) => `https://cdn.example.com/${key}`;
const PNG = `blogs/${uuid(1)}.png`;
const MP4 = `blogs/${uuid(2)}.mp4`;
const WEBP = `products/${uuid(3)}.webp`;

describe("extractBodyMediaKeys", () => {
  test("画像・動画・ラベル付き・HTML・参照形式のどの書き方でも取り出し、重複は除く", () => {
    const body = [
      `![画像](${url(PNG)})`,
      `![動画](${url(MP4)}){ラベル}`,
      `<img src="${url(WEBP)}" alt="">`,
      `![参照][ref]`,
      `[ref]: ${url(PNG)}`,
    ].join("\n\n");
    expect(extractBodyMediaKeys(body)).toEqual([PNG, MP4, WEBP]);
  });

  test("本文のメディアでない URL は取り出さない", () => {
    const body = [
      "![外部](https://example.com/image.png)",
      `![アイコン](${url(`careers/${uuid(4)}.png`)})`,
      `![サムネイル](${url(`product/thumbnail/${uuid(5)}/${uuid(6)}.png`)})`,
      `[記事](https://example.com/blogs/${uuid(7)})`,
      `![未対応の形式](${url(`blogs/${uuid(8)}.pngx`)})`,
      `![別の種別](${url(`my-blogs/${uuid(9)}.png`)})`,
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ].join("\n\n");
    expect(extractBodyMediaKeys(body)).toEqual([]);
  });
});

describe("findRemovedMediaKeys", () => {
  test("編集後の本文にないメディアだけを返す", () => {
    const before = `![a](${url(PNG)})\n\n![b](${url(MP4)})`;
    expect(findRemovedMediaKeys(before, `追記\n\n![b](${url(MP4)})`)).toEqual([PNG]);
  });

  test("位置や説明だけを変えたメディア・追加したメディアは返さない", () => {
    const before = `![a](${url(PNG)})\n\n文章`;
    const after = `文章\n\n![説明を変更](${url(PNG)})\n\n![追加](${url(MP4)})`;
    expect(findRemovedMediaKeys(before, after)).toEqual([]);
  });
});
