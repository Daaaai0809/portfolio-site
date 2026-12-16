import type { LinkCardData } from "@portfolio/schema";
import { decodeHTML, decodeHTMLAttribute } from "entities";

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

/** 空白をまとめて前後を除き、長すぎるものは切る。空なら undefined */
const clean = (value: string | undefined, maxLength = MAX_TITLE_LENGTH): string | undefined => {
  if (value === undefined) return undefined;
  // NOTE: &mdash; / &copy; などの名前付き文字参照も含めて変換する
  const text = decodeHTML(value).replace(/\s+/g, " ").trim();
  if (text === "") return undefined;
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
};

/**
 * HTML のタグ名などを比べるために、ASCII の大文字だけを小文字にする
 * NOTE: toLowerCase() は İ (U+0130) などを 2 文字にするため、元の HTML と位置がずれる。ASCII だけを変換して位置を保つ
 */
const asciiLowerCase = (value: string): string =>
  value.replace(/[A-Z]+/g, (upper) => upper.toLowerCase());

/**
 * from の位置の < から始まるタグの、終わりの > の位置を返す (閉じていなければ -1)
 * NOTE: 属性値の中の > (例: content="A > B") でタグが終わったとみなさないよう、引用符の中は読み飛ばす
 */
const tagEndOf = (source: string, from: number): number => {
  let quote: string | undefined;
  for (let i = from + 1; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (char === quote) quote = undefined;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ">") {
      return i;
    }
  }
  return -1;
};

/** 中身がタグとして解釈されない要素 (中にタグのような文字列があっても無視する) */
const RAW_TEXT_ELEMENTS = ["script", "style", "textarea", "title", "noscript", "template"];

/** < の直後が name で、その次が空白・/・> か (<metadata> を <meta> とみなさないため) */
const isTagNamed = (source: string, at: number, name: string): boolean =>
  source.startsWith(name, at + 1) && /^[\s/>]?$/.test(source[at + 1 + name.length] ?? "");

/**
 * 小文字にした HTML の、コメント (<!-- -->) と script / style などの中身を空白で塗りつぶす
 *
 * - 塗りつぶしても長さは変えない (元の HTML と位置を合わせたままにする)
 * - 入力を 1 回だけ前から読む。処理時間は入力の長さに比例する
 */
const maskInactive = (lowerHtml: string): string => {
  let masked = "";
  let index = 0;
  while (index < lowerHtml.length) {
    const start = lowerHtml.indexOf("<", index);
    if (start === -1) break;
    if (lowerHtml.startsWith("<!--", start)) {
      const close = lowerHtml.indexOf("-->", start + 4);
      const end = close === -1 ? lowerHtml.length : close + 3;
      masked += lowerHtml.slice(index, start) + " ".repeat(end - start);
      index = end;
      continue;
    }
    if (!/[a-z]/.test(lowerHtml[start + 1] ?? "")) {
      masked += lowerHtml.slice(index, start + 1);
      index = start + 1;
      continue;
    }
    // NOTE: タグは引用符の中も含めて丸ごと読み飛ばす (属性値の中の <!-- をコメントとみなさない)
    const end = tagEndOf(lowerHtml, start);
    if (end === -1) break;
    masked += lowerHtml.slice(index, end + 1);
    index = end + 1;
    const raw = RAW_TEXT_ELEMENTS.find((name) => isTagNamed(lowerHtml, start, name));
    // NOTE: HTML では <script /> のように書いても自己終了にならないため、/> でも中身として扱う
    if (raw) {
      const close = lowerHtml.indexOf(`</${raw}`, index);
      const contentEnd = close === -1 ? lowerHtml.length : close;
      masked += " ".repeat(contentEnd - index);
      index = contentEnd;
    }
  }
  return masked + lowerHtml.slice(index);
};

/**
 * name のタグ (例: <meta ...>) を前から順に取り出す
 *
 * - source は maskInactive で塗りつぶした HTML。コメント・script などの中のタグは対象外になる
 * - 入力を 1 回だけ前から読む (読み直さない)。閉じていないタグが大量にあるような HTML でも、処理時間は入力の長さに比例する
 */
function* scanTags(
  html: string,
  source: string,
  name: string,
): Generator<{ tag: string; end: number }> {
  let index = 0;
  while (index < source.length) {
    const start = source.indexOf(`<${name}`, index);
    if (start === -1) return;
    if (!isTagNamed(source, start, name)) {
      index = start + name.length + 1;
      continue;
    }
    const end = tagEndOf(source, start);
    // NOTE: 閉じていないタグがあれば、それ以降には完全なタグはないため終える
    if (end === -1) return;
    yield { tag: html.slice(start, end + 1), end: end + 1 };
    index = end + 1;
  }
}

/** <title> の中身を取り出す (正規表現を使わず、indexOf で前から 1 回だけ探す) */
const titleOf = (html: string, source: string): string | undefined => {
  for (const { end } of scanTags(html, source, "title")) {
    const contentEnd = source.indexOf("</title", end);
    return contentEnd === -1 ? undefined : html.slice(end, contentEnd);
  }
  return undefined;
};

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
    const url = new URL(decodeHTMLAttribute(value.trim()), baseUrl);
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
  const source = maskInactive(asciiLowerCase(html));
  const meta = new Map<string, string>();
  for (const { tag } of scanTags(html, source, "meta")) {
    const attributes = attributesOf(tag);
    const key = (attributes.property ?? attributes.name)?.toLowerCase();
    if (key && attributes.content !== undefined && !meta.has(key))
      meta.set(key, attributes.content);
  }

  let favicon: string | undefined;
  for (const { tag } of scanTags(html, source, "link")) {
    const attributes = attributesOf(tag);
    const rel = attributes.rel?.toLowerCase().split(/\s+/) ?? [];
    // NOTE: rel="icon" / "shortcut icon" を優先し、なければ apple-touch-icon を使う
    if (rel.includes("icon")) {
      favicon = attributes.href;
      break;
    }
    if (rel.includes("apple-touch-icon") && favicon === undefined) favicon = attributes.href;
  }

  const title = titleOf(html, source);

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
