import type { LinkCardData } from "@portfolio/schema";
import { decodeHTML, decodeHTMLAttribute } from "entities";

// NOTE: OGP の取得 (linkCard/linkCardRepository.ts) で使う、通信を伴わない処理。テストしやすいよう分けている

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 300;

/** ホスト名がプライベートなアドレス・ローカルのホストか */
const isPrivateHost = (hostname: string): boolean => {
  // NOTE: 末尾の . (localhost. のような DNS の絶対名) を除いてから判定する
  const host = hostname.toLowerCase().replace(/\.+$/, "");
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

/**
 * Content-Type が画像か (favicon として表示できるか)
 * NOTE: .ico は image/x-icon / image/vnd.microsoft.icon のほか、image/ico などで返されることがあるため image/* をすべて許可する
 */
export const isImageContentType = (contentType: string | null): boolean => {
  const mediaType = contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
  return mediaType.startsWith("image/") && mediaType.length > "image/".length;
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

/** 中身がタグとして解釈されない要素 (中にタグのような文字列があっても無視する) */
const RAW_TEXT_ELEMENTS = new Set(["script", "style", "textarea", "title", "noscript"]);

const isWhitespace = (char: string | undefined): boolean =>
  char === " " || char === "\t" || char === "\n" || char === "\r" || char === "\f";

/** タグ名の直後か (空白・/・> または入力の終わり。</titlecase> を </title> とみなさないため) */
const isTagNameEnd = (char: string | undefined): boolean =>
  char === undefined || isWhitespace(char) || char === "/" || char === ">";

/** lowerHtml の from 以降で、name の終了タグ (</name) が始まる位置を返す (なければ -1) */
const endTagIndexOf = (lowerHtml: string, name: string, from: number): number => {
  const open = `</${name}`;
  let index = from;
  while (true) {
    const found = lowerHtml.indexOf(open, index);
    if (found === -1 || isTagNameEnd(lowerHtml[found + open.length])) return found;
    index = found + open.length;
  }
};

/** 開始タグ 1 つ (name は小文字。title などの中身があるものは text に入れる) */
type StartTag = { name: string; tag: string; text?: string };

/**
 * HTML の開始タグを前から順に取り出す
 *
 * - タグは引用符の中も含めて丸ごと読み飛ばす。属性値の中のタグのような文字列 (例: data-x='<meta ...>') は対象外
 * - コメント (<!-- -->) と、script / style などの中身にあるタグも対象外
 * - <template> の中 (入れ子を含む) のタグも、ページには表示されないため対象外
 * - 入力を 1 回だけ前から読む (読み直さない)。閉じていないタグが大量にあるような HTML でも、処理時間は入力の長さに比例する
 */
function* startTagsOf(html: string): Generator<StartTag> {
  // NOTE: ASCII だけを小文字にする (位置を元の HTML と揃えたまま、終了タグを大文字・小文字を区別せず探す)
  const lowerHtml = asciiLowerCase(html);
  let templateDepth = 0;
  let index = 0;
  while (index < html.length) {
    const start = html.indexOf("<", index);
    if (start === -1) return;
    if (html.startsWith("<!--", start)) {
      const close = html.indexOf("-->", start + 4);
      if (close === -1) return;
      index = close + 3;
      continue;
    }
    // NOTE: 終了タグ (</...>) や <!DOCTYPE> などは読み飛ばす。</template> だけは入れ子の深さを数えるために見る
    if (!/[a-z]/i.test(html[start + 1] ?? "")) {
      if (
        templateDepth > 0 &&
        lowerHtml.startsWith("</template", start) &&
        isTagNameEnd(lowerHtml[start + "</template".length])
      ) {
        templateDepth--;
      }
      index = start + 1;
      continue;
    }
    // NOTE: 属性値の中の > (例: content="A > B") でタグが終わったとみなさないよう、引用符の中は読み飛ばす
    let quote: string | undefined;
    let end = -1;
    for (let i = start + 1; i < html.length; i++) {
      const char = html[i];
      if (quote) {
        if (char === quote) quote = undefined;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === ">") {
        end = i;
        break;
      }
    }
    // NOTE: 閉じていないタグがあれば、それ以降には完全なタグはないため終える
    if (end === -1) return;
    let nameEnd = start + 1;
    while (nameEnd < end && !isWhitespace(html[nameEnd]) && html[nameEnd] !== "/") nameEnd++;
    const name = asciiLowerCase(html.slice(start + 1, nameEnd));
    const tag = html.slice(start, end + 1);
    index = end + 1;
    if (name === "template") {
      templateDepth++;
      continue;
    }
    if (!RAW_TEXT_ELEMENTS.has(name)) {
      if (templateDepth === 0) yield { name, tag };
      continue;
    }
    // NOTE: HTML では <script /> のように書いても自己終了にならないため、終了タグまでを中身として扱う
    const close = endTagIndexOf(lowerHtml, name, index);
    if (close === -1) {
      if (templateDepth === 0) yield { name, tag };
      return;
    }
    if (templateDepth === 0) yield { name, tag, text: html.slice(index, close) };
    index = close;
  }
}

/**
 * タグの属性を取り出す (属性名は小文字にする)
 * NOTE: 正規表現を使わず前から 1 回だけ読む。長い属性名などで読み直しが起きないようにする
 */
const attributesOf = (tag: string): Record<string, string> => {
  const attributes: Record<string, string> = {};
  const end = tag.endsWith(">") ? tag.length - 1 : tag.length;
  let i = 1;
  // NOTE: タグ名を読み飛ばす
  while (i < end && !isWhitespace(tag[i]) && tag[i] !== "/") i++;
  while (i < end) {
    if (isWhitespace(tag[i]) || tag[i] === "/") {
      i++;
      continue;
    }
    const nameStart = i;
    // NOTE: 名前の先頭の = も名前の一部として扱う (必ず 1 文字以上進め、同じ位置に留まらない)
    i++;
    while (i < end && !isWhitespace(tag[i]) && tag[i] !== "/" && tag[i] !== "=") i++;
    const name = asciiLowerCase(tag.slice(nameStart, i));
    while (i < end && isWhitespace(tag[i])) i++;
    let value = "";
    if (tag[i] === "=") {
      i++;
      while (i < end && isWhitespace(tag[i])) i++;
      const quote = tag[i];
      if (quote === '"' || quote === "'") {
        const close = tag.indexOf(quote, i + 1);
        const valueEnd = close === -1 || close > end ? end : close;
        value = tag.slice(i + 1, valueEnd);
        i = valueEnd + 1;
      } else {
        const valueStart = i;
        while (i < end && !isWhitespace(tag[i])) i++;
        value = tag.slice(valueStart, i);
      }
    }
    if (!Object.hasOwn(attributes, name)) attributes[name] = value;
  }
  return attributes;
};

/** 文字コードの宣言を探す範囲 (先頭からのバイト数) */
const CHARSET_PRESCAN_BYTES = 4096;

/**
 * HTML の中の文字コードの宣言 (<meta charset> / <meta http-equiv="content-type" content="...; charset=...">) を探す
 * NOTE: 宣言は ASCII で書かれるため、呼び出し側は先頭のバイトを latin1 等で読んだ文字列を渡してよい
 */
export const declaredCharsetOf = (html: string): string | undefined => {
  for (const { name, tag } of startTagsOf(html)) {
    if (name !== "meta") continue;
    const attributes = attributesOf(tag);
    const charset = attributes.charset?.trim();
    if (charset) return charset;
    if (attributes["http-equiv"]?.trim().toLowerCase() === "content-type") {
      const declared = charsetOf(attributes.content ?? null);
      if (declared) return declared;
    }
  }
  return undefined;
};

/** BOM から文字コードを決める (なければ undefined) */
const bomCharsetOf = (bytes: Uint8Array): string | undefined => {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return "utf-8";
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return "utf-16be";
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return "utf-16le";
  return undefined;
};

/** 使える文字コードなら TextDecoder を返す (使えなければ undefined) */
const decoderOf = (charset: string | undefined): TextDecoder | undefined => {
  if (!charset) return undefined;
  try {
    return new TextDecoder(charset);
  } catch {
    return undefined;
  }
};

/**
 * HTML のバイト列を文字列にする
 *
 * 文字コードは BOM → Content-Type の charset → HTML の中の宣言 → UTF-8 の順に決める
 * NOTE: <meta charset="shift_jis"> だけで宣言しているページを UTF-8 で読むと文字化けするため、HTML の中の宣言も見る
 */
export const decodeHtml = (bytes: Uint8Array, contentType: string | null): string => {
  const prefix = new TextDecoder("latin1").decode(bytes.subarray(0, CHARSET_PRESCAN_BYTES));
  let declared = declaredCharsetOf(prefix);
  // NOTE: HTML の中で UTF-16 と宣言されていても、ASCII で読めている時点で UTF-16 ではないため UTF-8 とみなす (HTML の仕様と同じ)
  if (declared?.toLowerCase().startsWith("utf-16")) declared = "utf-8";
  const decoder =
    decoderOf(bomCharsetOf(bytes)) ??
    decoderOf(charsetOf(contentType)) ??
    decoderOf(declared) ??
    new TextDecoder("utf-8");
  return decoder.decode(bytes);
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

/** 候補を順に変換し、最初に undefined でなかった結果を返す */
const firstOf = (
  candidates: (string | undefined)[],
  convert: (value: string | undefined) => string | undefined,
): string | undefined => {
  for (const candidate of candidates) {
    const value = convert(candidate);
    if (value !== undefined) return value;
  }
  return undefined;
};

/**
 * HTML から OGP を取り出す
 *
 * - og:title / og:description / og:image / og:site_name と favicon (<link rel="icon">)
 * - ない場合は twitter:* / <title> / <meta name="description"> で代替する
 * - 画像・favicon の相対 URL は <base href> (なければ baseUrl = リダイレクト後の URL) から絶対 URL にする
 */
export const parseOgp = (html: string, baseUrl: string): LinkCardData => {
  const meta = new Map<string, string>();
  let icon: string | undefined;
  let appleTouchIcon: string | undefined;
  let title: string | undefined;
  let baseHref: string | undefined;
  for (const { name, tag, text } of startTagsOf(html)) {
    if (name === "meta") {
      const attributes = attributesOf(tag);
      const key = (attributes.property ?? attributes.name)?.toLowerCase();
      if (key && attributes.content !== undefined && !meta.has(key))
        meta.set(key, attributes.content);
    } else if (name === "link") {
      const attributes = attributesOf(tag);
      const rel = attributes.rel?.toLowerCase().split(/\s+/) ?? [];
      if (rel.includes("icon")) icon ??= attributes.href;
      else if (rel.includes("apple-touch-icon")) appleTouchIcon ??= attributes.href;
    } else if (name === "base") {
      // NOTE: href を持つ最初の <base> だけが有効 (HTML の仕様と同じ)
      baseHref ??= attributesOf(tag).href;
    } else if (name === "title") {
      title ??= text;
    }
  }
  // NOTE: rel="icon" / "shortcut icon" を優先し、なければ apple-touch-icon を使う
  const favicon = icon ?? appleTouchIcon;
  // NOTE: 画像・favicon の相対 URL は <base href> があればそれを基準にする (なければ取得した URL)
  const assetBase = absoluteHttpUrl(baseHref, baseUrl) ?? baseUrl;

  const data: LinkCardData = {
    url: baseUrl,
    // NOTE: 空・空白だけの値 (例: og:title="") は捨ててから、次の候補で代替する
    title: firstOf([meta.get("og:title"), meta.get("twitter:title"), title], (value) =>
      clean(value),
    ),
    description: firstOf(
      [meta.get("og:description"), meta.get("twitter:description"), meta.get("description")],
      (value) => clean(value, MAX_DESCRIPTION_LENGTH),
    ),
    image: firstOf(
      [meta.get("og:image"), meta.get("og:image:url"), meta.get("twitter:image")],
      (value) => absoluteHttpUrl(value, assetBase),
    ),
    siteName: clean(meta.get("og:site_name")),
    favicon: absoluteHttpUrl(favicon, assetBase),
  };
  // NOTE: 取得できなかった項目は省く (RPC でそのまま渡せるプレーンなオブジェクトにする)
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as LinkCardData;
};
