import { GoogleFont, render } from "@cf-wasm/og";
import { primary } from "@portfolio/ui/vars";
import { injectable } from "inversify";
import type { IOgImageRenderer, OgImageContent } from "../../../domain/ogImage/ogImageRenderer";

// NOTE: OGP 画像 (1200×630 の PNG) の生成。satori (HTML/CSS → SVG) と wasm のラスタライザ (SVG → PNG) を
//       @cf-wasm/og 経由で使う。Workers では実行時に wasm をコンパイルできないため、wasm は Worker のモジュールとして
//       アップロードする。Void (@cloudflare/vite-plugin) が .wasm の import を dev・ビルドともにモジュールとして扱う

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

/** 画像に入れるサイト名 */
export const OG_SITE_NAME = "Daaaai0809";

/** 画像の文字に使うフォント (Google Fonts)。サイトの font.sans の先頭と揃える */
const FONT_FAMILY = "Noto Sans JP";
const TITLE_WEIGHT = 700;
const SITE_NAME_WEIGHT = 500;

/** タイトルを表示する最大の行数。超えた分は … で省略する */
const TITLE_MAX_LINES = 3;

/**
 * satori に渡す要素 (React の要素と同じ形のプレーンなオブジェクト)
 * NOTE: アプリの JSX (React) に依存させないため、JSX ではなくこの形で組み立てる
 */
export type OgNode = {
  type: string;
  props: { style?: Record<string, string | number>; children?: OgNode | OgNode[] | string };
};

const el = (
  type: string,
  style: Record<string, string | number>,
  children?: OgNode | OgNode[] | string,
): OgNode => ({ type, props: { style, children } });

/** タイトルの長さ (文字数) に応じた文字サイズ。短いタイトルほど大きく描く */
export const titleFontSize = (title: string): number => {
  const length = [...title].length;
  if (length <= 20) return 72;
  if (length <= 40) return 60;
  return 52;
};

/** 空白をまとめて前後を除く (改行やタブを含むタイトルでも 1 つの段落として描く) */
export const normalizeTitle = (title: string): string => title.replace(/\s+/g, " ").trim();

/** OGP 画像の要素を組み立てる */
export const ogImageElement = ({ title, label }: OgImageContent): OgNode =>
  el(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      boxSizing: "border-box",
      padding: "72px 80px",
      backgroundColor: primary[950],
      backgroundImage: `linear-gradient(135deg, ${primary[950]} 0%, ${primary[900]} 100%)`,
      color: primary[50],
      fontFamily: FONT_FAMILY,
    },
    [
      // NOTE: 左上のアクセントの線
      el("div", {
        display: "flex",
        width: 96,
        height: 8,
        borderRadius: 4,
        backgroundColor: primary[400],
      }),
      el(
        "div",
        {
          display: "block",
          width: "100%",
          fontSize: titleFontSize(title),
          fontWeight: TITLE_WEIGHT,
          lineHeight: 1.4,
          lineClamp: TITLE_MAX_LINES,
          overflow: "hidden",
          wordBreak: "break-word",
        },
        title,
      ),
      el(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          paddingTop: 32,
          borderTop: `2px solid ${primary[800]}`,
        },
        [
          el(
            "div",
            { display: "flex", fontSize: 32, fontWeight: SITE_NAME_WEIGHT, color: primary[200] },
            OG_SITE_NAME,
          ),
          el(
            "div",
            { display: "flex", fontSize: 28, fontWeight: SITE_NAME_WEIGHT, color: primary[300] },
            label,
          ),
        ],
      ),
    ],
  );

/**
 * タイトルとページの種類から OGP 画像 (1200×630 の PNG) を生成する
 *
 * フォント (Noto Sans JP) は Google Fonts から、画像に描く文字だけのサブセットを取得する (text= を指定する)
 * NOTE: フォントを取得できないときは例外を投げる (日本語が描けない画像をキャッシュしないため)
 */
export const renderOgImage = async (content: OgImageContent): Promise<Uint8Array<ArrayBuffer>> => {
  const title = normalizeTitle(content.title);
  const { label } = content;
  const fonts = [
    new GoogleFont(FONT_FAMILY, { weight: TITLE_WEIGHT, text: title }),
    new GoogleFont(FONT_FAMILY, { weight: SITE_NAME_WEIGHT, text: `${OG_SITE_NAME}${label}` }),
  ];
  const png = await render(ogImageElement({ title, label }), {
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    fonts,
    // NOTE: サブセットのフォントはタイトルごとに異なり使い回せないため、フォントはキャッシュしない (画像をキャッシュする)
    cache: false,
  }).asPng();
  return png.image;
};

/** @cf-wasm/og (satori + wasm のラスタライザ) で生成する OGP 画像 */
@injectable()
export class OgImageRenderer implements IOgImageRenderer {
  render(content: OgImageContent): Promise<Uint8Array<ArrayBuffer>> {
    return renderOgImage(content);
  }
}
