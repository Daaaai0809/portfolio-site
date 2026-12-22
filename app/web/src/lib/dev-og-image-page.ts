import { html } from "void/html";
import { FIXED_OG_IMAGE_TITLE, PAGE_OGP } from "./page-ogp";

// NOTE: OGP 画像の確認用のページ (Vite の dev サーバーでのみ使う。routes/dev/og.dev.ts を参照)

const SAMPLE_TITLES = [
  "Hello, World!",
  "Void と vanilla-extract でポートフォリオを作った",
  "Cloudflare Workers で OGP 画像を生成する: satori と wasm のラスタライザを Vite でビルドするまで",
  "とても長いタイトルの記事。".repeat(8),
  "鬱蒼とした森で麒麟を見た 🦒 (JIS 第 2 水準・絵文字)",
];

const imageUrl = (title: string, label: string): string =>
  `/dev/og.png?${new URLSearchParams({ title, label })}`;

export const devOgImagePage = (title?: string) => {
  const titles = title ? [title, ...SAMPLE_TITLES] : SAMPLE_TITLES;
  // NOTE: 固定の画像 (public/images/og/*.png) は、ここで生成した画像を保存したもの
  const images = [
    ...Object.values(PAGE_OGP).map(({ label }) => ({ title: FIXED_OG_IMAGE_TITLE, label })),
    ...titles.flatMap((t) => ["Blog", "Product"].map((label) => ({ title: t, label }))),
  ];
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
        ${images.map(
          ({ title: t, label }) =>
            html`<figure>
              <a href="${imageUrl(t, label)}" target="_blank"
                ><img src="${imageUrl(t, label)}" alt="${t}"
              /></a>
              <figcaption>${t} (${label})</figcaption>
            </figure>`,
        )}
      </body>
    </html>`;
};
