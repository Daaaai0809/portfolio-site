/**
 * ページの _error に status と message を渡すための例外
 *
 * Void は status (400〜599) と getResponse() を持つ例外 (Hono の HTTPException と同じ形) を投げると、
 * ページへのリクエストでは _error を描画し、その status で応答する。
 * Void のアプリは hono に直接依存しないため、HTTPException の代わりにこのクラスを使う
 */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }

  /** ページ以外 (エラーページを描画しないリクエスト) への応答 */
  getResponse(): Response {
    return new Response(this.message, {
      status: this.status,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
