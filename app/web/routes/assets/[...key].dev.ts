import { defineHandler } from "void";

// NOTE: ローカル開発 (Vite の dev サーバー) では R2 のカスタムドメインがないため、ローカルの R2 から画像を配信する
// .dev の接尾辞により dev サーバーでだけ有効になる (dev / production では CDN から配信する)
export const GET = defineHandler(async (c) => {
  const key = decodeURIComponent(c.req.path.slice("/assets/".length));
  const object = await c.env.BUCKET.get(key);
  if (!object) return c.notFound();
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  return new Response(object.body, { headers });
});
