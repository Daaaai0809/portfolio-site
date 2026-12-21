/** 編集日を URL の v に入れる値 (エポックミリ秒) にする */
const versionOf = (updatedAt: Date): string => String(updatedAt.getTime());

/**
 * ブログ記事の OGP 画像のパス (`/blog/:id/og.png?v=<updated_at>`)
 *
 * NOTE: URL に編集日 (エポックミリ秒) を付けるため、タイトルを変えると別の URL (別のキャッシュ) になる。
 *       同じパスの画像は変わらないため、キャッシュのキーにも使う
 */
export const blogOgImagePath = (id: string, updatedAt: Date): string =>
  `/blog/${encodeURIComponent(id)}/og.png?v=${versionOf(updatedAt)}`;
