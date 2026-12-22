import type { Element, ElementContent, Root, RootContent } from "hast";

/** YouTube の動画 (埋め込みに使う ID と開始位置) */
export type YouTubeVideo = {
  /** 動画の ID (11 文字) */
  id: string;
  /** 開始位置 (秒) */
  start?: number;
};

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
]);
const YOUTUBE_PATH = /^\/(?:shorts|embed|live)\/([^/]+)\/?$/;

/** 開始位置 (`90` / `90s` / `1m30s` / `1h2m3s`) を秒にする。読めなければ undefined */
const parseStart = (value: string | null): number | undefined => {
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value) || undefined;
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!match || match[0] === "") return undefined;
  const [, h = "0", m = "0", s = "0"] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s) || undefined;
};

/**
 * YouTube の動画の URL なら、動画の ID と開始位置を返す
 *
 * 対応する URL: `youtube.com/watch?v=ID`・`youtu.be/ID`・`youtube.com/shorts/ID`・`youtube.com/embed/ID`・`youtube.com/live/ID`
 * (`m.` / `music.` / `www.` のサブドメインを含む)。開始位置は `t` / `start` (秒・`1m30s` 形式)
 */
export const parseYouTubeUrl = (value: string): YouTubeVideo | null => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  let id: string | undefined;
  if (url.hostname === "youtu.be") {
    id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  } else if (YOUTUBE_HOSTS.has(url.hostname)) {
    id =
      url.pathname === "/watch"
        ? (url.searchParams.get("v") ?? undefined)
        : YOUTUBE_PATH.exec(url.pathname)?.[1];
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;
  const start = parseStart(url.searchParams.get("t") ?? url.searchParams.get("start"));
  return start ? { id, start } : { id };
};

/**
 * 埋め込みの URL。Cookie を使わない youtube-nocookie.com で埋め込む
 * (再生するまで YouTube の Cookie を保存しない、YouTube の「プライバシー強化モード」)
 */
export const youTubeEmbedUrl = ({ id, start }: YouTubeVideo): string =>
  `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`;

/** 埋め込みの要素の目印の属性。値は動画の ID */
export const YOUTUBE_ATTRIBUTE = "data-youtube";

/** YouTube の埋め込み (<div data-youtube><iframe></div>) */
export const youTubeEmbed = (video: YouTubeVideo): Element => ({
  type: "element",
  tagName: "div",
  properties: { dataYoutube: video.id },
  children: [
    {
      type: "element",
      tagName: "iframe",
      properties: {
        src: youTubeEmbedUrl(video),
        title: "YouTube の動画",
        loading: "lazy",
        allow:
          "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
        referrerPolicy: "strict-origin-when-cross-origin",
        allowFullScreen: true,
      },
      children: [],
    },
  ],
});

/** 動画として表示するファイルの拡張子 (画像の記法 `![説明](URL)` / `!{ラベル}(URL)[説明]` で書く) */
const VIDEO_EXTENSION = /\.(?:mp4|webm)$/i;

/** 画像の記法の URL が動画のファイルか (パスの拡張子で判定する。クエリ・フラグメントは見ない) */
export const isVideoUrl = (value: string): boolean => {
  try {
    const { protocol, pathname } = new URL(value);
    return (protocol === "https:" || protocol === "http:") && VIDEO_EXTENSION.test(pathname);
  } catch {
    return false;
  }
};

const toVideo = (image: Element): Element => {
  const alt = typeof image.properties.alt === "string" ? image.properties.alt : "";
  return {
    type: "element",
    tagName: "video",
    properties: {
      src: image.properties.src,
      controls: true,
      preload: "metadata",
      playsInline: true,
      ...(alt ? { ariaLabel: alt, title: alt } : {}),
    },
    // NOTE: 動画を再生できないブラウザでは説明の文字を表示する
    children: alt ? [{ type: "text", value: alt }] : [],
  };
};

const replaceVideos = (nodes: (ElementContent | RootContent)[]): void => {
  nodes.forEach((node, index) => {
    if (node.type !== "element") return;
    const src = node.properties.src;
    if (node.tagName === "img" && typeof src === "string" && isVideoUrl(src)) {
      nodes[index] = toVideo(node);
      return;
    }
    replaceVideos(node.children);
  });
};

/**
 * 画像の記法で書いた動画のファイル (拡張子が mp4 / webm) を <video> にする rehype プラグイン
 *
 * NOTE: rehype-sanitize の後に置く。src は sanitize で http / https に限られた値をそのまま使う
 */
export const rehypeVideo = () => (tree: Root) => {
  replaceVideos(tree.children);
};

/** 拡大表示のダイアログの id の接頭辞。本文の HTML の id は sanitize で user-content- が付くため重ならない */
const IMAGE_ZOOM_ID_PREFIX = "image-zoom-";

/** 拡大表示のボタン (本文の画像) と、拡大した画像のダイアログ */
const toZoomable = (image: Element, id: string): { trigger: Element; dialog: Element } => {
  const alt = typeof image.properties.alt === "string" ? image.properties.alt : "";
  return {
    trigger: {
      type: "element",
      tagName: "button",
      properties: {
        type: "button",
        commandfor: id,
        command: "show-modal",
        dataImageZoom: "",
        ariaLabel: alt ? `画像を拡大する: ${alt}` : "画像を拡大する",
      },
      children: [image],
    },
    dialog: {
      type: "element",
      tagName: "dialog",
      properties: { id, dataImageZoomDialog: "", ariaLabel: alt || "拡大した画像" },
      children: [
        {
          type: "element",
          tagName: "button",
          properties: { type: "button", commandfor: id, command: "close", ariaLabel: "閉じる" },
          // NOTE: 開くまで読み込まないよう lazy にする (同じ URL のためキャッシュも効く)
          children: [
            {
              type: "element",
              tagName: "img",
              properties: { src: image.properties.src, alt, loading: "lazy", decoding: "async" },
              children: [],
            },
          ],
        },
      ],
    },
  };
};

const replaceImages = (nodes: (ElementContent | RootContent)[], dialogs: Element[]): void => {
  nodes.forEach((node, index) => {
    if (node.type !== "element") return;
    // NOTE: リンクにした画像は、リンクとしての動作を優先して拡大しない
    if (node.tagName === "a") return;
    if (node.tagName === "img" && typeof node.properties.src === "string") {
      const { trigger, dialog } = toZoomable(node, `${IMAGE_ZOOM_ID_PREFIX}${dialogs.length + 1}`);
      nodes[index] = trigger;
      dialogs.push(dialog);
      return;
    }
    replaceImages(node.children, dialogs);
  });
};

/**
 * 本文の画像を押すと拡大表示できるようにする rehype プラグイン
 *
 * - 画像をボタンで包み、押すと拡大した画像のダイアログ (<dialog>) を開く。ダイアログのどこを押しても (Esc でも) 閉じる
 * - 開閉は Invoker Commands (commandfor / command) で行い、JavaScript を使わない (公開サイトの island でないページでも動く)
 * - <dialog> は <p> の中に置けないため、本文の末尾にまとめて置く
 *
 * NOTE: rehype-sanitize の後に置く (本文の HTML から commandfor などを書けないよう、sanitize では許可しない)。
 *       rehypeVideo の後に置き、動画にした画像は対象にしない
 */
export const rehypeImageZoom = () => (tree: Root) => {
  const dialogs: Element[] = [];
  replaceImages(tree.children, dialogs);
  tree.children.push(...dialogs);
};
