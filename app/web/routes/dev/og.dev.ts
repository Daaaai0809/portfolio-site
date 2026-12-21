import { defineHandler } from "void";
import { devOgImagePage } from "../../src/lib/dev-og-image-page";

// NOTE: OGP 画像の確認用のページ。.dev の接尾辞により Vite の dev サーバーでだけ有効になる
// サンプルのタイトルの画像を一覧し、?title=... で任意のタイトルの画像を追加で表示する
export const GET = defineHandler(async (c) => c.html(await devOgImagePage(c.req.query("title"))));
