/** Noto Sans JP (Google Fonts)。太さはトークンの fontWeight (400 / 500 / 700) に合わせる */
export const FONT_STYLESHEET_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap";

/**
 * Web フォント (Noto Sans JP) を読み込む。<head> に置く
 *
 * NOTE: font.sans の先頭が Noto Sans JP のため、読み込むとサイト全体の文字が Noto Sans JP になる。
 *       読み込み中・読み込めないときは OS のフォント (ヒラギノ角ゴ等) で表示する (display=swap)
 */
export const FontLinks = () => (
  <>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
    <link rel="stylesheet" href={FONT_STYLESHEET_URL} />
  </>
);
