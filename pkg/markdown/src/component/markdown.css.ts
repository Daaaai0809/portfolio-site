import { vars } from "@portfolio/ui/vars";
import {
  createVar,
  type GlobalStyleRule,
  globalStyle,
  keyframes,
  style,
} from "@vanilla-extract/css";

// NOTE: 本文の配色。値は @portfolio/ui のデザイントークン (#11) を参照する
export const markdownVars = {
  text: createVar(),
  muted: createVar(),
  link: createVar(),
  border: createVar(),
  surface: createVar(),
  inlineCode: createVar(),
};

// NOTE: コードハイライトの配色。highlight.js の GitHub Dark テーマ (styles/github-dark.css) と同じ値
export const highlightVars = {
  foreground: createVar(),
  background: createVar(),
  keyword: createVar(),
  entity: createVar(),
  constant: createVar(),
  string: createVar(),
  variable: createVar(),
  comment: createVar(),
  tag: createVar(),
  heading: createVar(),
  bullet: createVar(),
  additionForeground: createVar(),
  additionBackground: createVar(),
  deletionForeground: createVar(),
  deletionBackground: createVar(),
};

const content = style({
  vars: {
    [markdownVars.text]: vars.color.foreground,
    [markdownVars.muted]: vars.color.muted,
    [markdownVars.link]: vars.color.link,
    [markdownVars.border]: vars.color.border,
    [markdownVars.surface]: vars.color.surface,
    [markdownVars.inlineCode]: vars.color.surfaceHover,
    [highlightVars.foreground]: "#c9d1d9",
    [highlightVars.background]: "#0d1117",
    [highlightVars.keyword]: "#ff7b72",
    [highlightVars.entity]: "#d2a8ff",
    [highlightVars.constant]: "#79c0ff",
    [highlightVars.string]: "#a5d6ff",
    [highlightVars.variable]: "#ffa657",
    [highlightVars.comment]: "#8b949e",
    [highlightVars.tag]: "#7ee787",
    [highlightVars.heading]: "#1f6feb",
    [highlightVars.bullet]: "#f2cc60",
    [highlightVars.additionForeground]: "#aff5b4",
    [highlightVars.additionBackground]: "#033a16",
    [highlightVars.deletionForeground]: "#ffdcd7",
    [highlightVars.deletionBackground]: "#67060c",
  },
  fontSize: "16px",
  lineHeight: 1.8,
  color: markdownVars.text,
  wordBreak: "break-word",
});

// NOTE: 「URL だけの行」から作るリンクカード (@portfolio/ui の LinkCard)。段落と同じ間隔を空ける
const linkCard = style({ marginBlock: "16px" });

// NOTE: React では HTML の文字列を要素で包んで描画する (dangerouslySetInnerHTML)。
//       包んだ要素は display: contents にし、本文の要素が content の直下にあるのと同じ見た目にする
const html = style({ display: "contents" });

const scoped = (selectors: string) =>
  selectors
    .split(",")
    .map((selector) => `${content} ${selector.trim()}`)
    .join(", ");

// --- ブロック要素 ---
// NOTE: @portfolio/ui のリセットで見出し・リスト等の既定スタイルが消えるため、本文用に付け直す

globalStyle(`${content} > :first-child, ${content} > ${html}:first-child > :first-child`, {
  marginTop: 0,
});
globalStyle(`${content} > :last-child, ${content} > ${html}:last-child > :last-child`, {
  marginBottom: 0,
});

globalStyle(scoped("p, ul, ol, blockquote, pre, table, details, hr, .katex-display"), {
  margin: "16px 0",
});

globalStyle(scoped("h1, h2, h3, h4, h5, h6"), {
  fontWeight: 700,
  lineHeight: 1.4,
  scrollMarginTop: "16px",
});
globalStyle(scoped("h1"), { fontSize: "2em", margin: "40px 0 16px" });
globalStyle(scoped("h2"), {
  fontSize: "1.5em",
  margin: "40px 0 16px",
  paddingBottom: "0.3em",
  borderBottom: `1px solid ${markdownVars.border}`,
});
globalStyle(scoped("h3"), { fontSize: "1.25em", margin: "32px 0 12px" });
globalStyle(scoped("h4, h5, h6"), { fontSize: "1em", margin: "24px 0 8px" });

// NOTE: リンクカードの中のリンク・画像には本文のスタイルを当てない (LinkCard の見た目のままにする)
globalStyle(`${content} a:not(${linkCard} a)`, {
  color: markdownVars.link,
  textDecoration: "underline",
});

globalStyle(scoped("ul"), { listStyle: "disc", paddingLeft: "2em" });
globalStyle(scoped("ol"), { listStyle: "decimal", paddingLeft: "2em" });
globalStyle(scoped("li + li"), { marginTop: "4px" });
globalStyle(scoped("li > ul, li > ol"), { margin: "4px 0" });
globalStyle(scoped(".contains-task-list"), { listStyle: "none", paddingLeft: "1em" });
globalStyle(scoped(".task-list-item > input"), { marginRight: "0.5em", verticalAlign: "middle" });

globalStyle(scoped("blockquote"), {
  padding: "0 1em",
  color: markdownVars.muted,
  borderLeft: `4px solid ${markdownVars.border}`,
});

globalStyle(scoped("hr"), { border: 0, borderTop: `1px solid ${markdownVars.border}` });

globalStyle(`${content} img:not(${linkCard} img)`, { maxWidth: "100%", height: "auto" });

const zoomIn = keyframes({ from: { opacity: 0, transform: "scale(0.96)" } });

// NOTE: 押すと拡大表示する画像 (rehypeImageZoom)。ボタンの見た目は消し、画像だけを見せる
globalStyle(scoped("button[data-image-zoom]"), {
  display: "inline-block",
  maxWidth: "100%",
  padding: 0,
  border: 0,
  background: "none",
  font: "inherit",
  verticalAlign: "middle",
  cursor: "zoom-in",
});
globalStyle(scoped("button[data-image-zoom]:focus-visible"), {
  outline: `2px solid ${markdownVars.link}`,
  outlineOffset: "2px",
});
globalStyle(scoped("button[data-image-zoom] > img"), { display: "block" });

// NOTE: 拡大した画像のダイアログ。画面いっぱいに広げ、どこを押しても閉じるよう中身をボタンにする
globalStyle(scoped("dialog[data-image-zoom-dialog]"), {
  width: "100vw",
  maxWidth: "100vw",
  height: "100dvh",
  maxHeight: "100dvh",
  margin: 0,
  padding: 0,
  border: 0,
  background: "transparent",
});
globalStyle(scoped("dialog[data-image-zoom-dialog]::backdrop"), { background: "rgb(0 0 0 / 0.8)" });
globalStyle(scoped("dialog[data-image-zoom-dialog] > button"), {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  height: "100%",
  padding: "24px",
  border: 0,
  background: "none",
  cursor: "zoom-out",
  // NOTE: 画面全体がボタンのため、フォーカスの枠は画面の縁に出るだけで役に立たない (開いていること自体がフォーカスの位置を示す)
  outline: "none",
});
// NOTE: 小さい画像も画面に収まる大きさまで拡大する (縦横比は保つ)
globalStyle(scoped("dialog[data-image-zoom-dialog] img"), {
  width: "100%",
  height: "100%",
  maxWidth: "100%",
  objectFit: "contain",
});
globalStyle(scoped("dialog[data-image-zoom-dialog][open]"), {
  animation: `${zoomIn} 0.2s ease-out`,
  "@media": { "(prefers-reduced-motion: reduce)": { animation: "none" } },
});

// NOTE: 画像の記法で書いた動画のファイル (<video>) と YouTube の埋め込み。本文の幅に合わせ、動画は中央に置く
globalStyle(scoped("video"), {
  display: "block",
  marginInline: "auto",
  maxWidth: "100%",
  height: "auto",
  borderRadius: "8px",
});
// NOTE: ラベル付きの画像・動画 (rehypeMediaLabel)。中央に置き、下にラベルを表示する
globalStyle(scoped("[data-media-figure]"), { display: "block", textAlign: "center" });
globalStyle(scoped("[data-media-figure] + [data-media-figure]"), { marginTop: "16px" });
globalStyle(scoped("[data-media-caption]"), {
  display: "block",
  marginTop: "8px",
  fontSize: "14px",
  lineHeight: 1.6,
  color: markdownVars.muted,
});
globalStyle(scoped("[data-youtube]"), {
  margin: "16px 0",
  aspectRatio: "16 / 9",
  maxWidth: "100%",
});
globalStyle(scoped("[data-youtube] > iframe"), {
  display: "block",
  width: "100%",
  height: "100%",
  border: 0,
  borderRadius: "8px",
});

// NOTE: 折りたたみ (details) は枠で囲む。開閉の矢印は既定のマーカーを消して自前で描き、
//       閉じているときは下向き・開いているときは上向きにする (向きは回転で切り替える)
const DETAILS_DURATION = "0.25s";
// NOTE: ゆっくり動き出し、速く動いて、ゆっくり止まる
const DETAILS_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

globalStyle(scoped("details"), {
  padding: "0 16px",
  border: `1px solid ${markdownVars.border}`,
  borderRadius: "8px",
  // NOTE: 中身の高さ (auto) との間を補間して開閉をアニメーションさせる。対応していないブラウザではすぐに開閉する
  interpolateSize: "allow-keywords",
} as GlobalStyleRule);
globalStyle(scoped("details > summary"), {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "12px 0",
  cursor: "pointer",
  listStyle: "none",
});
globalStyle(scoped("details > summary::-webkit-details-marker"), { display: "none" });
globalStyle(scoped("details > summary::before"), {
  content: '""',
  flexShrink: 0,
  width: "7px",
  height: "7px",
  borderRight: `2px solid ${markdownVars.muted}`,
  borderBottom: `2px solid ${markdownVars.muted}`,
  transform: "translateY(-2px) rotate(45deg)",
  transition: `transform ${DETAILS_DURATION} ${DETAILS_EASING}`,
});
globalStyle(scoped("details[open] > summary::before"), {
  transform: "translateY(2px) rotate(225deg)",
});
globalStyle(scoped("details[open] > summary"), {
  borderBottom: `1px solid ${markdownVars.border}`,
});
// NOTE: 中身 (summary 以外) の部分。閉じるときも高さを 0 まで縮めてから隠す (content-visibility を遅らせる)
globalStyle(scoped("details::details-content"), {
  blockSize: 0,
  overflow: "hidden",
  transition: `block-size ${DETAILS_DURATION} ${DETAILS_EASING}, content-visibility ${DETAILS_DURATION} allow-discrete`,
});
globalStyle(scoped("details[open]::details-content"), { blockSize: "auto" });
globalStyle(scoped("details > summary::before, details::details-content"), {
  "@media": { "(prefers-reduced-motion: reduce)": { transition: "none" } },
});
globalStyle(scoped("details > summary:focus-visible"), {
  outline: `2px solid ${markdownVars.link}`,
  outlineOffset: "2px",
  borderRadius: "4px",
});

// NOTE: テーブル自体をブロックにして横スクロールさせ、列数の多いテーブルでも本文の幅をはみ出さないようにする
globalStyle(scoped("table"), {
  display: "block",
  width: "fit-content",
  maxWidth: "100%",
  overflowX: "auto",
  borderCollapse: "collapse",
  fontSize: "14px",
  lineHeight: 1.6,
});
globalStyle(scoped("th, td"), {
  padding: "8px 12px",
  border: `1px solid ${markdownVars.border}`,
  textAlign: "left",
  verticalAlign: "top",
  // NOTE: 本文の break-word のままだと狭い幅で単語が 1 文字ずつ折り返されるため、セル内は通常の折り返しにして横スクロールに任せる
  wordBreak: "normal",
});
globalStyle(scoped("th"), {
  fontWeight: 700,
  backgroundColor: markdownVars.surface,
  whiteSpace: "nowrap",
});
globalStyle(scoped('th[align="center"], td[align="center"]'), { textAlign: "center" });
globalStyle(scoped('th[align="right"], td[align="right"]'), { textAlign: "right" });

// --- 脚注 ---

globalStyle(scoped(".footnotes"), {
  marginTop: "40px",
  paddingTop: "16px",
  fontSize: "14px",
  color: markdownVars.muted,
  borderTop: `1px solid ${markdownVars.border}`,
});

// NOTE: 脚注の見出し (remark-rehype が sr-only を付ける) を視覚的に隠す。
//       本文は実行時に生成される HTML のため、ここで定義する
globalStyle(scoped(".sr-only"), {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  borderWidth: 0,
});

// --- 数式 ---

// NOTE: ブロックの数式は幅が足りないときに横スクロールさせる
globalStyle(scoped(".katex-display"), { overflowX: "auto", overflowY: "hidden" });

// --- コード ---

globalStyle(scoped("code"), {
  fontFamily: vars.font.mono,
  fontSize: "0.875em",
});
globalStyle(scoped(":not(pre) > code"), {
  padding: "0.2em 0.4em",
  borderRadius: vars.radius.md,
  backgroundColor: markdownVars.inlineCode,
});
globalStyle(scoped("pre"), {
  overflowX: "auto",
  padding: "16px",
  borderRadius: vars.radius.md,
  lineHeight: 1.6,
  color: highlightVars.foreground,
  backgroundColor: highlightVars.background,
});

// --- コードハイライト (highlight.js の GitHub Dark テーマ相当) ---

const highlightColors: [selectors: string, color: string][] = [
  [
    ".hljs-doctag, .hljs-keyword, .hljs-meta .hljs-keyword, .hljs-template-tag, .hljs-template-variable, .hljs-type, .hljs-variable.language_",
    highlightVars.keyword,
  ],
  [
    ".hljs-title, .hljs-title.class_, .hljs-title.class_.inherited__, .hljs-title.function_",
    highlightVars.entity,
  ],
  [
    ".hljs-attr, .hljs-attribute, .hljs-literal, .hljs-meta, .hljs-number, .hljs-operator, .hljs-variable, .hljs-selector-attr, .hljs-selector-class, .hljs-selector-id",
    highlightVars.constant,
  ],
  [".hljs-regexp, .hljs-string, .hljs-meta .hljs-string", highlightVars.string],
  [".hljs-built_in, .hljs-symbol", highlightVars.variable],
  [".hljs-comment, .hljs-code, .hljs-formula", highlightVars.comment],
  [".hljs-name, .hljs-quote, .hljs-selector-tag, .hljs-selector-pseudo", highlightVars.tag],
  [".hljs-subst, .hljs-emphasis, .hljs-strong", highlightVars.foreground],
  [".hljs-section", highlightVars.heading],
  [".hljs-bullet", highlightVars.bullet],
];

for (const [selectors, color] of highlightColors) {
  globalStyle(scoped(selectors), { color });
}

globalStyle(scoped(".hljs-section, .hljs-strong"), { fontWeight: 700 });
globalStyle(scoped(".hljs-emphasis"), { fontStyle: "italic" });
globalStyle(scoped(".hljs-addition"), {
  color: highlightVars.additionForeground,
  backgroundColor: highlightVars.additionBackground,
});
globalStyle(scoped(".hljs-deletion"), {
  color: highlightVars.deletionForeground,
  backgroundColor: highlightVars.deletionBackground,
});

export const markdownStyles = { content, linkCard, html };
