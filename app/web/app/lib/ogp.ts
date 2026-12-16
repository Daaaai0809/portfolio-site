import type { LinkCardData } from "@portfolio/schema";

// NOTE: OGP の取得 (services/link-card.ts) で使う、通信を伴わない処理。テストしやすいよう分けている

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 300;

/** ホスト名がプライベートなアドレス・ローカルのホストか */
const isPrivateHost = (hostname: string): boolean => {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return true;
  }
  // NOTE: IPv6 のアドレスを直接指定したものは、判定を簡単にするためすべて拒否する
  if (host.startsWith("[")) return true;
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const [a = 0, b = 0] = ipv4.slice(1).map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
};

/** OGP を取得してよい URL か (http / https で、プライベートなアドレス・ローカルのホストではない) */
export const isFetchableUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !isPrivateHost(url.hostname);
  } catch {
    return false;
  }
};

/**
 * Content-Type の charset を取り出す (なければ undefined)
 * NOTE: charset="shift_jis" のように引用符で囲まれていることがあるため、引用符を外す
 */
export const charsetOf = (contentType: string | null): string | undefined => {
  const value = contentType?.match(/charset\s*=\s*("[^"]*"|'[^']*'|[^;\s]+)/i)?.[1];
  const charset = value?.replace(/^["']|["']$/g, "").trim();
  return charset ? charset : undefined;
};

const decodeEntities = (value: string): string =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");

/** 空白をまとめて前後を除き、長すぎるものは切る。空なら undefined */
const clean = (value: string | undefined, maxLength = MAX_TITLE_LENGTH): string | undefined => {
  if (value === undefined) return undefined;
  const text = decodeEntities(value).replace(/\s+/g, " ").trim();
  if (text === "") return undefined;
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
};

/**
 * タグ全体に一致する正規表現。属性値の中の > (例: content="A > B") でタグが終わったとみなさないよう、引用符の中は読み飛ばす
 */
const tagPattern = (name: string) =>
  new RegExp(String.raw`<${name}\b(?:[^>"']|"[^"]*"|'[^']*')*>`, "gi");

/** タグの属性を取り出す (属性名は小文字にする) */
const attributesOf = (tag: string): Record<string, string> => {
  const attributes: Record<string, string> = {};
  for (const match of tag.matchAll(
    /([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g,
  )) {
    const name = match[1]?.toLowerCase();
    if (name && !(name in attributes)) attributes[name] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
};

/** 相対 URL を絶対 URL にし、http / https 以外 (data: 等) は捨てる */
const absoluteHttpUrl = (value: string | undefined, baseUrl: string): string | undefined => {
  if (!value) return undefined;
  try {
    const url = new URL(decodeEntities(value.trim()), baseUrl);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
};

/**
 * HTML から OGP を取り出す
 *
 * - og:title / og:description / og:image / og:site_name と favicon (<link rel="icon">)
 * - ない場合は twitter:* / <title> / <meta name="description"> で代替する
 * - 画像・favicon の相対 URL は baseUrl (リダイレクト後の URL) から絶対 URL にする
 */
export const parseOgp = (html: string, baseUrl: string): LinkCardData => {
  const meta = new Map<string, string>();
  for (const [tag] of html.matchAll(tagPattern("meta"))) {
    const attributes = attributesOf(tag);
    const key = (attributes.property ?? attributes.name)?.toLowerCase();
    if (key && attributes.content !== undefined && !meta.has(key))
      meta.set(key, attributes.content);
  }

  let favicon: string | undefined;
  for (const [tag] of html.matchAll(tagPattern("link"))) {
    const attributes = attributesOf(tag);
    const rel = attributes.rel?.toLowerCase().split(/\s+/) ?? [];
    // NOTE: rel="icon" / "shortcut icon" を優先し、なければ apple-touch-icon を使う
    if (rel.includes("icon")) {
      favicon = attributes.href;
      break;
    }
    if (rel.includes("apple-touch-icon") && favicon === undefined) favicon = attributes.href;
  }

  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];

  const data: LinkCardData = {
    url: baseUrl,
    title: clean(meta.get("og:title") ?? meta.get("twitter:title") ?? title),
    description: clean(
      meta.get("og:description") ?? meta.get("twitter:description") ?? meta.get("description"),
      MAX_DESCRIPTION_LENGTH,
    ),
    image: absoluteHttpUrl(
      meta.get("og:image") ?? meta.get("og:image:url") ?? meta.get("twitter:image"),
      baseUrl,
    ),
    siteName: clean(meta.get("og:site_name")),
    favicon: absoluteHttpUrl(favicon, baseUrl),
  };
  // NOTE: 取得できなかった項目は省く (RPC でそのまま渡せるプレーンなオブジェクトにする)
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as LinkCardData;
};
