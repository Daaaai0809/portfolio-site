import { defineHandler } from "void";
import { renderOgImage } from "../../src/infra/og/ogImage/ogImageRenderer";

// NOTE: 任意のタイトルの OGP 画像を生成する (確認用。キャッシュしない)。.dev の接尾辞により Vite の dev サーバーでだけ有効になる
export const GET = defineHandler(async (c) => {
  const image = await renderOgImage(c.req.query("title") || "タイトル");
  return c.body(image, 200, { "content-type": "image/png", "cache-control": "no-store" });
});
