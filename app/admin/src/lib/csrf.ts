/** 状態を変えないメソッド (CSRF の確認をしない) */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF 対策: 状態を変えるリクエスト (POST / PUT / DELETE など) が同じオリジンのページから送られたか
 *
 * - Origin ヘッダーがあれば、リクエストの URL のオリジンと一致すること
 * - Origin が無ければ (古いブラウザ等)、Sec-Fetch-Site が same-origin であること
 * NOTE: Access のセッションは Cookie (CF_Authorization) のため、他のサイトから admin の API を送らせる攻撃を防ぐ。
 *       Void のアプリは hono を直接の依存にしないため、hono/csrf の代わりにここで確かめる
 */
export const isSameOriginRequest = (request: Request): boolean => {
  if (SAFE_METHODS.has(request.method)) return true;
  const origin = request.headers.get("origin");
  if (origin !== null) return origin === new URL(request.url).origin;
  return request.headers.get("sec-fetch-site") === "same-origin";
};
