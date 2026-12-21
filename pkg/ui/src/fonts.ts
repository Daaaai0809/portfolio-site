/**
 * Web フォント (Noto Sans JP、Google Fonts)。太さはトークンの fontWeight (400 / 500 / 700) に合わせる
 *
 * NOTE: font.sans の先頭が Noto Sans JP のため、読み込むとサイト全体の文字が Noto Sans JP になる。
 *       読み込み中・読み込めないときは OS のフォント (ヒラギノ角ゴ等) で表示する (display=swap)
 */
export const FONT_STYLESHEET_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap";

/**
 * Web フォントを読み込む <link> (Void の void.config.ts の head.link にそのまま渡せる形)
 *
 * NOTE: スタイルやコンポーネントを読み込まない (Node で読む void.config.ts・Storybook の main.ts から import するため)
 */
export const fontLinks: { rel: string; href: string; crossorigin?: string }[] = [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
  { rel: "stylesheet", href: FONT_STYLESHEET_URL },
];

/** fontLinks を HTML にする (Storybook の previewHead に足す) */
export const fontLinksHtml = () =>
  fontLinks
    .map(
      ({ rel, href, crossorigin }) =>
        `<link rel="${rel}" href="${href}"${crossorigin === undefined ? "" : " crossorigin"} />`,
    )
    .join("\n");
