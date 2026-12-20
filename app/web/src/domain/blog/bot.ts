/**
 * クローラー・リンクのプレビュー・HTTP クライアントなど、人の閲覧ではないアクセスの User-Agent
 * NOTE: 閲覧数から除外するための簡易な判定。厳密な bot の検出ではない
 */
const BOT_USER_AGENT =
  /bot|crawl|spider|slurp|archiver|facebookexternalhit|embedly|preview|headless|lighthouse|curl|wget|python-requests|httpclient|go-http-client|node-fetch|axios/i;

/** 閲覧数に数えないアクセスか。User-Agent が無いアクセスも数えない */
export const isBot = (userAgent: string | null | undefined): boolean =>
  !userAgent?.trim() || BOT_USER_AGENT.test(userAgent);
