import { describe, expect, test } from "bun:test";
import {
  charsetOf,
  decodeHtml,
  declaredCharsetOf,
  isFetchableUrl,
  isImageContentType,
  parseOgp,
} from "./ogpParser";

describe("isFetchableUrl", () => {
  test.each([
    ["https://example.com/a", true],
    ["http://example.com", true],
    ["ftp://example.com", false],
    ["javascript:alert(1)", false],
    ["http://localhost:8787", false],
    ["http://app.localhost", false],
    ["http://printer.local", false],
    ["http://127.0.0.1", false],
    ["http://10.0.0.1", false],
    ["http://172.16.0.1", false],
    ["http://172.32.0.1", true],
    ["http://192.168.1.1", false],
    ["http://169.254.169.254", false],
    ["http://100.64.0.1", false],
    ["http://[::1]", false],
    ["not a url", false],
  ])("%s → %p", (url, expected) => {
    expect(isFetchableUrl(url)).toBe(expected);
  });
});

describe("parseOgp", () => {
  test("og:* を取り出し、画像・favicon の相対 URL を絶対 URL にする", () => {
    const html = `
      <html><head>
        <title>タイトル (title)</title>
        <meta property="og:title" content="OGP のタイトル &amp; 記号">
        <meta property="og:description" content="説明文">
        <meta property="og:image" content="/images/ogp.png">
        <meta property="og:site_name" content="Example">
        <link rel="icon" href="/favicon.svg">
      </head><body></body></html>`;

    expect(parseOgp(html, "https://example.com/blog/post")).toEqual({
      url: "https://example.com/blog/post",
      title: "OGP のタイトル & 記号",
      description: "説明文",
      image: "https://example.com/images/ogp.png",
      siteName: "Example",
      favicon: "https://example.com/favicon.svg",
    });
  });

  test("og:* がないときは <title> / meta description / twitter:* で代替する", () => {
    const html = `
      <head>
        <title>
          ページの   タイトル
        </title>
        <meta name="description" content='meta の説明'>
        <meta name="twitter:image" content="https://cdn.example.com/a.jpg">
      </head>`;

    expect(parseOgp(html, "https://example.com")).toEqual({
      url: "https://example.com",
      title: "ページの タイトル",
      description: "meta の説明",
      image: "https://cdn.example.com/a.jpg",
    });
  });

  test("http / https 以外の画像 (data: 等) は捨て、何もなければ URL だけを返す", () => {
    const html = '<meta property="og:image" content="data:image/png;base64,AAAA">';
    expect(parseOgp(html, "https://example.com")).toEqual({ url: "https://example.com" });
  });

  test("rel=icon がなければ apple-touch-icon を favicon にする", () => {
    const html = '<link rel="apple-touch-icon" href="/apple.png">';
    expect(parseOgp(html, "https://example.com/x").favicon).toBe("https://example.com/apple.png");
  });

  test("長すぎる説明は切る", () => {
    const html = `<meta property="og:description" content="${"あ".repeat(400)}">`;
    expect(parseOgp(html, "https://example.com").description?.length).toBe(300);
  });
});

describe("parseOgp の属性値", () => {
  test("属性値の中の > でタグが終わったとみなさない", () => {
    const html = `<meta property="og:title" content="A > B"><meta name="description" content='x > 0 のとき'>`;
    expect(parseOgp(html, "https://example.com")).toEqual({
      url: "https://example.com",
      title: "A > B",
      description: "x > 0 のとき",
    });
  });
});

describe("charsetOf", () => {
  test.each([
    ["text/html; charset=shift_jis", "shift_jis"],
    ['text/html; charset="shift_jis"', "shift_jis"],
    ["text/html; charset='EUC-JP'", "EUC-JP"],
    ["text/html;charset=UTF-8; foo=bar", "UTF-8"],
    ["text/html", undefined],
    [null, undefined],
  ])("%p → %p", (contentType, expected) => {
    expect(charsetOf(contentType)).toBe(expected);
  });
});

describe("parseOgp の文字参照と処理時間", () => {
  test("名前付きの文字参照 (&mdash; / &copy; 等) も変換する", () => {
    const html = "<title>Tom &amp; Jerry &mdash; Official &copy; 2026 caf&eacute;</title>";
    expect(parseOgp(html, "https://example.com").title).toBe("Tom & Jerry — Official © 2026 café");
  });

  test("<metadata> 等の別のタグを meta とみなさない", () => {
    const html =
      '<metadata property="og:title" content="x"></metadata><meta property="og:title" content="y">';
    expect(parseOgp(html, "https://example.com").title).toBe("y");
  });

  test("閉じていないタグが大量にあっても、時間をかけずに処理を終える", () => {
    const html =
      "<meta ".repeat(80_000) +
      '<link rel="icon" href="/a"'.repeat(10_000) +
      "<title".repeat(80_000);
    const started = performance.now();
    parseOgp(html, "https://example.com");
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("parseOgp の HTML の解釈", () => {
  test("İ など、小文字にすると長さが変わる文字があっても位置がずれない", () => {
    const html =
      '<head><title>İstanbul</title><meta property="og:site_name" content="İİ Site"></head>';
    const data = parseOgp(html, "https://example.com");
    expect(data.title).toBe("İstanbul");
    expect(data.siteName).toBe("İİ Site");
  });

  test("コメントの中のタグは無視する", () => {
    const html =
      '<!-- <meta property="og:title" content="Old title"> --><meta property="og:title" content="Real title">';
    expect(parseOgp(html, "https://example.com").title).toBe("Real title");
  });

  test("script / style の中のタグのような文字列は無視する", () => {
    const html = [
      '<script>const s = \'<meta property="og:title" content="In script">\';</script>',
      '<style>/* <link rel="icon" href="/style.ico"> */</style>',
      '<meta property="og:title" content="Real title">',
      '<link rel="icon" href="/real.ico">',
    ].join("");
    const data = parseOgp(html, "https://example.com");
    expect(data.title).toBe("Real title");
    expect(data.favicon).toBe("https://example.com/real.ico");
  });

  test("属性値の中の <!-- をコメントの始まりとみなさない", () => {
    const html =
      '<meta property="og:description" content="a <!-- b"><meta property="og:title" content="Title">';
    const data = parseOgp(html, "https://example.com");
    expect(data.description).toBe("a <!-- b");
    expect(data.title).toBe("Title");
  });

  test("閉じていないコメント・script が大量にあっても、時間をかけずに処理を終える", () => {
    const html = "<!-- <script>".repeat(50_000) + "<script>".repeat(50_000);
    const started = performance.now();
    parseOgp(html, "https://example.com");
    expect(performance.now() - started).toBeLessThan(500);
  });

  test("ほかの要素の属性値の中にあるタグのような文字列は無視する", () => {
    const html =
      '<head data-template=\'<meta property="og:title" content="Fake"><title>Fake</title>\'>' +
      '<meta property="og:title" content="Real"><title>Real title</title></head>';
    const data = parseOgp(html, "https://example.com");
    expect(data.title).toBe("Real");
  });

  test("大文字のタグ・終了タグも扱う", () => {
    const html = '<HEAD><TITLE>Upper</TITLE><META NAME="description" CONTENT="desc"></HEAD>';
    const data = parseOgp(html, "https://example.com");
    expect(data.title).toBe("Upper");
    expect(data.description).toBe("desc");
  });

  test("値のない属性・引用符のない値・= の前後の空白も読む", () => {
    const html =
      '<meta itemprop property = og:title content= "Spaced" ><link rel=icon href=/a.ico>';
    const data = parseOgp(html, "https://example.com");
    expect(data.title).toBe("Spaced");
    expect(data.favicon).toBe("https://example.com/a.ico");
  });

  test("長い属性名や、値のない属性が大量にあっても、時間をかけずに処理を終える", () => {
    const html =
      `<meta ${"a".repeat(200_000)}>` +
      `<meta ${"b ".repeat(100_000)}>` +
      `<meta ${"=".repeat(100_000)}>` +
      "<script></script>".repeat(10_000);
    const started = performance.now();
    parseOgp(html, "https://example.com");
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("decodeHtml", () => {
  // NOTE: 「テスト」の Shift_JIS
  const sjisTest = [0x83, 0x65, 0x83, 0x58, 0x83, 0x67];
  const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
  const bytesOf = (...parts: (string | number[])[]) =>
    new Uint8Array(parts.flatMap((part) => (typeof part === "string" ? ascii(part) : part)));

  test("Content-Type に charset がなければ <meta charset> の文字コードで読む", () => {
    const bytes = bytesOf('<head><meta charset="shift_jis"><title>', sjisTest, "</title>");
    expect(parseOgp(decodeHtml(bytes, "text/html"), "https://example.com").title).toBe("テスト");
  });

  test('<meta http-equiv="Content-Type"> の charset でも読む', () => {
    const bytes = bytesOf(
      '<meta http-equiv="Content-Type" content="text/html; charset=Shift_JIS"><title>',
      sjisTest,
      "</title>",
    );
    expect(parseOgp(decodeHtml(bytes, null), "https://example.com").title).toBe("テスト");
  });

  test("Content-Type の charset を HTML の中の宣言より優先する", () => {
    const bytes = bytesOf('<meta charset="utf-8"><title>', sjisTest, "</title>");
    expect(
      parseOgp(decodeHtml(bytes, "text/html; charset=shift_jis"), "https://example.com").title,
    ).toBe("テスト");
  });

  test("宣言がなければ UTF-8 で読む", () => {
    const bytes = new TextEncoder().encode("<title>日本語</title>");
    expect(parseOgp(decodeHtml(bytes, "text/html"), "https://example.com").title).toBe("日本語");
  });

  test("使えない文字コードの宣言は無視して UTF-8 で読む", () => {
    const bytes = new TextEncoder().encode('<meta charset="no-such-charset"><title>日本語</title>');
    expect(parseOgp(decodeHtml(bytes, null), "https://example.com").title).toBe("日本語");
  });

  test("コメントの中の宣言は無視する", () => {
    expect(declaredCharsetOf('<!-- <meta charset="shift_jis"> --><meta charset="euc-jp">')).toBe(
      "euc-jp",
    );
  });
});

describe("parseOgp の <base href>", () => {
  test("画像・favicon の相対 URL は <base href> を基準にする", () => {
    const html =
      '<base href="https://cdn.example.com/assets/"><base href="https://ignored.example/">' +
      '<link rel="icon" href="icon.png"><meta property="og:image" content="og.png">';
    const data = parseOgp(html, "https://example.com/post");
    expect(data.url).toBe("https://example.com/post");
    expect(data.favicon).toBe("https://cdn.example.com/assets/icon.png");
    expect(data.image).toBe("https://cdn.example.com/assets/og.png");
  });

  test("<base href> が相対 URL なら取得した URL から解決し、http / https 以外なら使わない", () => {
    expect(
      parseOgp('<base href="/static/"><link rel="icon" href="i.png">', "https://example.com/a/b")
        .favicon,
    ).toBe("https://example.com/static/i.png");
    expect(
      parseOgp(
        '<base href="javascript:alert(1)"><link rel="icon" href="i.png">',
        "https://example.com/a/b",
      ).favicon,
    ).toBe("https://example.com/a/i.png");
  });
});

describe("parseOgp の title / script / template の終わり", () => {
  test("</titlecase> のような別の名前の終了タグで title を終えない", () => {
    expect(parseOgp("<title>Using </titlecase> in HTML</title>", "https://example.com").title).toBe(
      "Using </titlecase> in HTML",
    );
  });

  test("</scripture> のような文字列で script を終えない", () => {
    const html =
      '<script>const s = "</scripture><meta property=og:title content=Fake>";</script>' +
      '<meta property="og:title" content="Real">';
    expect(parseOgp(html, "https://example.com").title).toBe("Real");
  });

  test("入れ子の template の中のタグも無視する", () => {
    const html =
      '<template><template></template><meta property="og:title" content="Inactive"></template>' +
      '<meta property="og:title" content="Real">';
    expect(parseOgp(html, "https://example.com").title).toBe("Real");
  });

  test("template の中の script に </template> があっても template を終えない", () => {
    const html =
      '<template><script>"</template>"</script><meta property="og:title" content="Inactive"></template>' +
      '<meta property="og:title" content="Real">';
    expect(parseOgp(html, "https://example.com").title).toBe("Real");
  });

  test("別の名前の終了タグのような文字列が大量にあっても、時間をかけずに処理を終える", () => {
    const html = `<title>${"</titlex".repeat(100_000)}` + "<template>".repeat(50_000);
    const started = performance.now();
    parseOgp(html, "https://example.com");
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("isFetchableUrl の末尾の .", () => {
  test.each([
    "http://localhost./",
    "http://app.internal./",
    "http://printer.local../",
    "http://127.0.0.1./",
  ])("%s を拒否する", (url) => {
    expect(isFetchableUrl(url)).toBe(false);
  });
});

describe("parseOgp の空の値", () => {
  test("空・空白だけの og:* は捨てて、次の候補で代替する", () => {
    const html =
      '<title>Real title</title><meta property="og:title" content="">' +
      '<meta property="og:description" content="  "><meta name="description" content="Desc">' +
      '<meta property="og:image" content=""><meta name="twitter:image" content="/i.png">';
    const data = parseOgp(html, "https://example.com");
    expect(data.title).toBe("Real title");
    expect(data.description).toBe("Desc");
    expect(data.image).toBe("https://example.com/i.png");
  });
});

describe("isImageContentType", () => {
  test.each([
    ["image/png", true],
    ["image/x-icon", true],
    ["image/vnd.microsoft.icon", true],
    ["IMAGE/SVG+XML; charset=utf-8", true],
    ["text/html; charset=utf-8", false],
    ["application/octet-stream", false],
    ["image/", false],
    ["", false],
    [null, false],
  ])("%p → %p", (contentType, expected) => {
    expect(isImageContentType(contentType)).toBe(expected);
  });
});
