import { defineHandler } from "void";
import { renderOgImage } from "../../src/infra/og/ogImage/ogImageRenderer";

// NOTE: 任意のタイトル (title)・右下の表記 (label) の OGP 画像を生成する (確認用。キャッシュしない)。
//       .dev の接尾辞により Vite の dev サーバーでだけ有効になる
export const GET = defineHandler(async (c) => {
  const image = await renderOgImage({
    title: c.req.query("title") || "タイトル",
    label: c.req.query("label") || "Blog",
  });
  return c.body(image, 200, { "content-type": "image/png", "cache-control": "no-store" });
});
