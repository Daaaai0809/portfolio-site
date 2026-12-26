/** 保存済みのファイル */
export type StoredFile = {
  key: string;
  /** 保存した日時 */
  uploadedAt: Date;
};

/**
 * ファイル (画像・動画などのメディア) の保存先
 * NOTE: ファイルの種類によらない操作だけを持つ。未設定のときの代替 (デフォルトアイコン等) は使う側のドメインで決める
 */
export interface IStorage {
  /** キーが prefix で始まるファイルをすべて返す */
  list(prefix: string): Promise<StoredFile[]>;
  /** ファイルが保存されているか */
  exists(key: string): Promise<boolean>;
  /** ファイルを保存する (中身をすべて読み込んであるもの) */
  put(key: string, data: Uint8Array, contentType: string): Promise<void>;
  /**
   * ファイルを中身のストリームのまま保存する (全体をメモリに読み込まない)
   * 実際のバイト数が size と違えば StoredSizeMismatchError を投げ、保存しない
   */
  putStream(
    key: string,
    data: ReadableStream<Uint8Array>,
    size: number,
    contentType: string,
  ): Promise<void>;
  /** ファイルを削除する。無ければ何もしない */
  delete(key: string): Promise<void>;
  /** ファイルの配信 URL */
  getUrl(key: string): string;
}

/** ストリームで保存したファイルの実際のサイズが、宣言したサイズと一致しなかった */
export class StoredSizeMismatchError extends Error {
  constructor(
    readonly key: string,
    options?: { cause?: unknown },
  ) {
    super(`保存したファイルのサイズが宣言と一致しません: ${key}`, options);
    this.name = "StoredSizeMismatchError";
  }
}
