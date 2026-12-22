/** OGP 画像に描く内容 */
export type OgImageContent = {
  /** 中央に大きく描くタイトル */
  title: string;
  /** 右下に描くページの種類 (例: Blog / Product) */
  label: string;
};

/** OGP 画像の生成 */
export interface IOgImageRenderer {
  /**
   * タイトルとページの種類から OGP 画像 (1200×630 の PNG) を生成する
   * 生成できなければ (フォントを取得できない等) 例外を投げる
   */
  render(content: OgImageContent): Promise<Uint8Array<ArrayBuffer>>;
}
