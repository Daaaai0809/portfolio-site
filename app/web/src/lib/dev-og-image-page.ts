import { html } from "void/html";

// NOTE: OGP 画像の確認用のページ (Vite の dev サーバーでのみ使う。routes/dev/og.dev.ts を参照)

const SAMPLE_TITLES = [
  "Hello, World!",
  "Void と vanilla-extract でポートフォリオを作った",
  "Cloudflare Workers で OGP 画像を生成する: satori と wasm のラスタライザを Vite でビルドするまで",
  "とても長いタイトルの記事。".repeat(8),
  "鬱蒼とした森で麒麟を見た 🦒 (JIS 第 2 水準・絵文字)",
];

export const devOgImagePage = (title?: string) => {
  const titles = title ? [title, ...SAMPLE_TITLES] : SAMPLE_TITLES;
  return html`<!doctype html>
    <html lang="ja">
      <head>
        <meta charset="utf-8" />
        <title>OGP 画像の確認</title>
        <style>
          body {
            font-family: sans-serif;
            margin: 24px;
            background: #f4f0f6;
          }
          figure {
            margin: 0 0 32px;
          }
          img {
            width: 600px;
            height: 315px;
            border: 1px solid #ccc;
            display: block;
          }
          figcaption {
            margin-top: 8px;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <h1>OGP 画像の確認 (1200×630 を半分の大きさで表示)</h1>
        <form method="get" action="/dev/og">
          <input name="title" size="80" placeholder="確認したいタイトル" value="${title ?? ""}" />
          <button type="submit">生成</button>
        </form>
        ${titles.map(
          (t) =>
            html`<figure>
              <a href="/dev/og.png?title=${encodeURIComponent(t)}" target="_blank"
                ><img src="/dev/og.png?title=${encodeURIComponent(t)}" alt="${t}"
              /></a>
              <figcaption>${t}</figcaption>
            </figure>`,
        )}
      </body>
    </html>`;
};
