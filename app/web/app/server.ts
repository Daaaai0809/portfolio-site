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

showRoutes(app);

export default app;
