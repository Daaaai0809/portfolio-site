import {
  type LinkCardData,
  type LinkCards,
  linkCardUrlsSchema,
  ok,
  type Result,
} from "@portfolio/schema";
import { decodeHtml, isFetchableUrl, isImageContentType, parseOgp } from "../lib/ogp";
import type { ServiceContext } from "./context";
import { withInput } from "./result";

// NOTE: OGP は表示時に取得してキャッシュする (#14 / #47 で決定)。保存先は Cache API (caches.default)
const SUCCESS_TTL_SECONDS = 7 * 24 * 60 * 60;
const FAILURE_TTL_SECONDS = 60 * 60;
const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;
/** 読み込む HTML の上限。OGP は <head> にあるため、先頭から上限までだけを読む */
const MAX_HTML_BYTES = 512 * 1024;
// NOTE: 個人を特定できる情報は入れない
const USER_AGENT = "Mozilla/5.0 (compatible; PortfolioLinkCard/1.0)";

type CachedOgp = { ok: true; data: LinkCardData } | { ok: false };

// NOTE: 保存する内容の形を変えたら v を上げる (古い形のキャッシュを読まないため)。v2: 読み込めない favicon を null にする
const cacheKey = (url: string) =>
  new Request(`https://link-card.cache/ogp?v=2&url=${encodeURIComponent(url)}`);

/** Cache API (Workers の caches.default)。ない実行環境 (bun test など) ではキャッシュしない */
const cacheStorage = (): Cache | undefined =>
  typeof caches !== "undefined" && "default" in caches
    ? (caches as unknown as { default: Cache }).default
    : undefined;

const readCache = async (url: string): Promise<CachedOgp | undefined> => {
  const response = await cacheStorage()?.match(cacheKey(url));
  return response ? ((await response.json()) as CachedOgp) : undefined;
};

const writeCache = async (url: string, value: CachedOgp) => {
  const ttl = value.ok ? SUCCESS_TTL_SECONDS : FAILURE_TTL_SECONDS;
  await cacheStorage()?.put(
    cacheKey(url),
    new Response(JSON.stringify(value), {
      headers: { "content-type": "application/json", "cache-control": `max-age=${ttl}` },
    }),
  );
};

/** リダイレクトを最大 MAX_REDIRECTS 回まで、行き先も確かめながらたどる。最終的な URL (相対 URL の解決に使う) も返す */
const fetchFollowingRedirects = async (
  url: string,
  accept: string,
): Promise<{ response: Response; url: string } | undefined> => {
  let current = url;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    if (!isFetchableUrl(current)) return undefined;
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": USER_AGENT, accept },
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      current = new URL(location, current).href;
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      return undefined;
    }
    return { response, url: current };
  }
  return undefined;
};

/**
 * HTML を先頭から上限まで読む
 * NOTE: </head> で止めない。コメントや script の中の </head> で止めると、その後ろの meta を読めないまま結果をキャッシュしてしまうため
 */
const readHtml = async (response: Response): Promise<string> => {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (bytes < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    // NOTE: 最後のチャンクは上限までの分だけを残す (大きなチャンクで上限を超えて読まない)
    const chunk = value.subarray(0, MAX_HTML_BYTES - bytes);
    chunks.push(chunk);
    bytes += chunk.byteLength;
  }
  await reader.cancel().catch(() => {});
  // NOTE: 文字コードを HTML の中の宣言からも決めるため、バイト列を集めてからまとめて文字列にする
  const body = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return decodeHtml(body, response.headers.get("content-type"));
};

/**
 * favicon を読み込めるか (取得でき、画像として返されるか)
 * NOTE: LinkCard (@portfolio/ui) は読み込めない favicon をブラウザの onError で差し替えるが、
 *       サーバーだけで描画するページでは効かないため、読み込めるものだけをカードに渡す (#74 / #75 で決定)
 */
const isLoadableFavicon = async (url: string): Promise<boolean> => {
  try {
    const fetched = await fetchFollowingRedirects(url, "image/*");
    if (!fetched) return false;
    // NOTE: 中身は使わないため読まずに閉じる
    await fetched.response.body?.cancel();
    return isImageContentType(fetched.response.headers.get("content-type"));
  } catch {
    return false;
  }
};

/**
 * 読み込める favicon を決める。<link rel="icon"> がなければサイトの /favicon.ico を確認する
 * どちらも読み込めなければ null にする (LinkCard は favicon を省略すると確認していない /favicon.ico を使うため)
 */
const withLoadableFavicon = async (data: LinkCardData, pageUrl: string): Promise<LinkCardData> => {
  const candidate = data.favicon ?? new URL("/favicon.ico", pageUrl).href;
  return { ...data, favicon: (await isLoadableFavicon(candidate)) ? candidate : null };
};

const fetchOgp = async (url: string): Promise<CachedOgp> => {
  try {
    const fetched = await fetchFollowingRedirects(url, "text/html,application/xhtml+xml");
    if (!fetched) return { ok: false };
    // NOTE: メディアタイプは大文字・小文字を区別しない (TEXT/HTML も HTML として扱う)
    if (!fetched.response.headers.get("content-type")?.toLowerCase().includes("html")) {
      await fetched.response.body?.cancel();
      return { ok: false };
    }
    const html = await readHtml(fetched.response);
    // NOTE: カードのリンク先は、リダイレクト後ではなく本文に書かれた URL にする
    // NOTE: favicon の確認の結果も OGP と一緒にキャッシュする
    const data = await withLoadableFavicon(parseOgp(html, fetched.url), fetched.url);
    return { ok: true, data: { ...data, url } };
  } catch (e) {
    console.warn("OGP の取得に失敗しました", url, e instanceof Error ? e.message : e);
    return { ok: false };
  }
};

const getOgp = async (url: string): Promise<LinkCardData> => {
  const cached = await readCache(url).catch(() => undefined);
  const result = cached ?? (await fetchOgp(url));
  if (!cached) await writeCache(url, result).catch(() => {});
  // NOTE: 取得できなかったときも URL だけのカードとして表示できるよう、URL だけを返す
  //       favicon は確認していないため null にする (サーバーで描画するため、読み込めない画像を出さない)
  return result.ok ? result.data : { url, favicon: null };
};

/**
 * Markdown の「URL だけの行」の URL (@portfolio/markdown の extractLinkCardUrls) の OGP を取得する
 *
 * 結果は Cache API に保存する (成功: 7 日 / 失敗: 1 時間)。取得できなかった URL は { url, favicon: null } だけを返す
 */
export const getLinkCards = (_ctx: ServiceContext, urls: string[]): Promise<Result<LinkCards>> =>
  withInput(linkCardUrlsSchema, urls, async (input) => {
    const unique = [...new Set(input)];
    const entries = await Promise.all(unique.map(async (url) => [url, await getOgp(url)] as const));
    return ok(Object.fromEntries(entries));
  });
