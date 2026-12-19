/**
 * ファイル (画像・動画などのメディア) の保存先
 * NOTE: ファイルの種類によらない操作だけを持つ。未設定のときの代替 (デフォルトアイコン等) は使う側のドメインで決める
 */
export interface IStorage {
  /** ファイルが保存されているか */
  exists(key: string): Promise<boolean>;
  /** ファイルを削除する。無ければ何もしない */
  delete(key: string): Promise<void>;
  /** ファイルの配信 URL */
  getUrl(key: string): string;
}
