/** 画像の保存先 */
export interface IImageStorage {
  /** 画像が保存されているか */
  exists(key: string): Promise<boolean>;
  /** 画像を削除する。無ければ何もしない */
  delete(key: string): Promise<void>;
  /** 画像の配信 URL。キーが未設定ならデフォルトアイコンの URL */
  getUrl(key: string | null): string;
}
