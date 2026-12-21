import type { ImageKind, Result } from "@portfolio/schema";

/** 保存するファイル */
export type StoredFile = {
  /** 種別 (保存先のキーの接頭辞になる) */
  kind: ImageKind;
  contentType: string;
  data: ArrayBuffer;
};

/**
 * 中身をストリームで渡すファイル (大きな動画など、全体をメモリに読まずに保存するもの)
 * NOTE: size は宣言したサイズ。保存先は実際のバイト数と一致しなければ保存しない
 */
export type StreamedFile = {
  /** 種別 (保存先のキーの接頭辞になる) */
  kind: ImageKind;
  contentType: string;
  size: number;
  data: ReadableStream<Uint8Array>;
};

/**
 * ファイル (画像・動画などのメディア) の保存先
 * NOTE: ファイルの中身の検証は保存先で行うため、結果を Result で返す
 */
export interface IStorage {
  /** ファイルを保存し、キーと配信 URL を返す */
  save(file: StoredFile): Promise<Result<{ key: string; url: string }>>;
  /** 中身をストリームのまま保存し、キーと配信 URL を返す */
  saveStream(file: StreamedFile): Promise<Result<{ key: string; url: string }>>;
  delete(key: string): Promise<Result<null>>;
}
