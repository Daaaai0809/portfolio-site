import type { ImageKind, Result } from "@portfolio/schema";

/** 保存するファイル */
export type StoredFile = {
  /** 種別 (保存先のキーの接頭辞になる) */
  kind: ImageKind;
  contentType: string;
  data: ArrayBuffer;
};

/**
 * ファイル (画像・動画などのメディア) の保存先
 * NOTE: ファイルの中身の検証は保存先で行うため、結果を Result で返す
 */
export interface IStorage {
  /** ファイルを保存し、キーと配信 URL を返す */
  save(file: StoredFile): Promise<Result<{ key: string; url: string }>>;
  delete(key: string): Promise<Result<null>>;
}
