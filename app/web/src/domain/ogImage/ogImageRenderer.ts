/** OGP 画像の生成 */
export interface IOgImageRenderer {
  /**
   * 記事のタイトルから OGP 画像 (1200×630 の PNG) を生成する
   * 生成できなければ (フォントを取得できない等) 例外を投げる
   */
  render(title: string): Promise<Uint8Array<ArrayBuffer>>;
}
