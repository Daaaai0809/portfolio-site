import { describe, expect, test } from "bun:test";
import { extractLinkCardUrls } from "./link-card";
import { markdownToHtml } from "./markdown-to-html";
import { isVideoUrl, parseYouTubeUrl } from "./media";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeUrl", () => {
  test.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&list=PL123`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}`,
  ])("動画の ID を取り出す: %s", (url) => {
    expect(parseYouTubeUrl(url)).toEqual({ id: ID });
  });

  test.each([
    [`https://youtu.be/${ID}?t=90`, 90],
    [`https://youtu.be/${ID}?t=90s`, 90],
    [`https://www.youtube.com/watch?v=${ID}&t=1m30s`, 90],
    [`https://www.youtube.com/watch?v=${ID}&start=3723`, 3723],
    [`https://www.youtube.com/watch?v=${ID}&t=1h2m3s`, 3723],
  ])("開始位置を秒にする: %s", (url, start) => {
    expect(parseYouTubeUrl(url)).toEqual({ id: ID, start });
  });

  test.each([
    "https://www.youtube.com/",
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/@channel",
    `https://example.com/watch?v=${ID}`,
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `javascript:alert(1)//youtu.be/${ID}`,
    "not a url",
  ])("YouTube の動画でない URL は null: %s", (url) => {
    expect(parseYouTubeUrl(url)).toBeNull();
  });
});

describe("isVideoUrl", () => {
  test("パスの拡張子が mp4 / webm なら動画", () => {
    expect(isVideoUrl("https://assets.example.com/blogs/a.mp4")).toBe(true);
    expect(isVideoUrl("https://assets.example.com/blogs/a.WEBM?v=1")).toBe(true);
    expect(isVideoUrl("https://assets.example.com/blogs/a.png")).toBe(false);
    expect(isVideoUrl("https://example.com/?file=a.mp4")).toBe(false);
  });
});

describe("markdownToHtml (メディア)", () => {
  test("画像の記法の動画ファイルは <video> にし、説明を aria-label と代わりの文字にする", () => {
    expect(markdownToHtml("![デモ](https://assets.example.com/blogs/a.mp4)").trim()).toBe(
      '<p><video src="https://assets.example.com/blogs/a.mp4" controls preload="metadata" playsinline aria-label="デモ" title="デモ">デモ</video></p>',
    );
  });

  test("画像は押すと拡大表示するボタンで包み、拡大した画像のダイアログを本文の末尾に置く", () => {
    expect(markdownToHtml("![図](https://assets.example.com/blogs/a.png)\n\n後").trim()).toBe(
      [
        '<p><button type="button" commandfor="image-zoom-1" command="show-modal" data-image-zoom="" aria-label="画像を拡大する: 図"><img src="https://assets.example.com/blogs/a.png" alt="図"></button></p>',
        '<p>後</p><dialog id="image-zoom-1" data-image-zoom-dialog="" aria-label="図"><button type="button" commandfor="image-zoom-1" command="close" aria-label="閉じる"><img src="https://assets.example.com/blogs/a.png" alt="図" loading="lazy" decoding="async"></button></dialog>',
      ].join("\n"),
    );
  });

  test("画像ごとに別のダイアログにし、リンクにした画像・動画は拡大の対象にしない", () => {
    const html = markdownToHtml(
      "![a](https://a.example/a.png) ![b](https://a.example/b.png)\n\n[![c](https://a.example/c.png)](https://b.example)\n\n![d](https://a.example/d.mp4)",
    );
    expect(html.match(/command="show-modal"/g)).toHaveLength(2);
    expect(html).toContain('<dialog id="image-zoom-2"');
    expect(html).toContain(
      '<a href="https://b.example"><img src="https://a.example/c.png" alt="c"></a>',
    );
    expect(html).not.toContain("image-zoom-3");
  });

  test("本文の HTML から拡大の開閉の属性は書けない", () => {
    const html = markdownToHtml(
      '<button commandfor="x" command="show-modal">x</button><dialog id="x" open>y</dialog>',
    );
    expect(html).not.toContain('commandfor="x"');
    expect(html).not.toContain("<dialog");
  });

  test("本文に書いた <video> / <iframe> の HTML は落とす", () => {
    const html = markdownToHtml(
      '<video src="https://example.com/a.mp4" autoplay></video>\n\n<iframe src="https://example.com/"></iframe>',
    );
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<iframe");
  });

  test("YouTube の URL だけの行は youtube-nocookie.com で埋め込み、リンクカードにしない", () => {
    const markdown = `https://youtu.be/${ID}?t=90\n\nhttps://example.com/`;
    const html = markdownToHtml(markdown);
    expect(html).toContain(
      `<div data-youtube="${ID}"><iframe src="https://www.youtube-nocookie.com/embed/${ID}?start=90"`,
    );
    expect(html).not.toContain(`data-link-card="https://youtu.be/`);
    expect(extractLinkCardUrls(markdown)).toEqual(["https://example.com/"]);
  });

  test("文中の YouTube のリンクは埋め込まない", () => {
    expect(markdownToHtml(`動画は https://youtu.be/${ID} です`)).not.toContain("<iframe");
  });
});
