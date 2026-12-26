import type { ImageKey } from "@portfolio/schema";

/** 保存した画像 */
export type UploadedImageOutput = {
  /** 保存先のキー。DB にはこの値を保存する */
  key: ImageKey;
  /** 配信 URL */
  url: string;
};

/** 保存したメディア (画像・動画) */
export type UploadedMediaOutput = {
  /** 保存先のキー (`{種別}/{UUID v7}.{拡張子}`) */
  key: string;
  /** 配信 URL */
  url: string;
};

/** 使われていないメディアを片付けた結果 */
export type RemovedMediaOutput = {
  /** 削除した件数 */
  deleted: number;
  /** 削除に失敗した件数 (次回の片付けで再び対象になる) */
  failed: number;
};
