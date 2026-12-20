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
