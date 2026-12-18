import { showRoutes } from "hono/dev";
import { createApp } from "honox/server";

const app = createApp();

// NOTE: ローカル開発 (Vite の dev サーバー) では R2 のカスタムドメインがないため、ローカルの R2 から画像を配信する
// import.meta.env.DEV はビルド時に false に置き換わるため、dev / production では登録されない (CDN から配信する)
if (import.meta.env.DEV) {
  app.get("/assets/*", async (c) => {
    const key = decodeURIComponent(c.req.path.slice("/assets/".length));
    const object = await c.env.BUCKET.get(key);
    if (!object) return c.notFound();
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    return new Response(object.body, { headers });
  });
}

// NOTE: OGP 画像の確認用 (Vite の dev サーバーでのみ有効)。/dev/og でサンプルのタイトルの画像を一覧し、
//       /dev/og.png?title=... で任意のタイトルの画像を生成する (キャッシュしない)
if (import.meta.env.DEV) {
  const { renderOgImage } = await import("./lib/og-image");
  const { devOgImagePage } = await import("./lib/dev-og-image-page");
  app.get("/dev/og", (c) => c.html(devOgImagePage(c.req.query("title"))));
  app.get("/dev/og.png", async (c) => {
    const image = await renderOgImage(c.req.query("title") || "タイトル");
    return c.body(image, 200, { "content-type": "image/png", "cache-control": "no-store" });
  });
}

showRoutes(app);

export default app;
