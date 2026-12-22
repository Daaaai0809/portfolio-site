import { generateId, IMAGE_EXTENSIONS, type ImageContentType } from "@portfolio/schema";

/** Product のサムネイル。保存済みの Product では表示順に並べて持つ */
export type ProductThumbnail = {
  /** UUID v7 */
  id: string;
  /** 画像のキー */
  key: string;
};

/** Product ごとのサムネイルの保存先 */
const keyPrefix = (productId: string): string => `product/thumbnail/${productId}/`;

/** サムネイルの保存先のキー。`product/thumbnail/{Product の ID}/{UUID v7}.{拡張子}` */
export const productThumbnailKey = (productId: string, contentType: ImageContentType): string =>
  `${keyPrefix(productId)}${generateId()}.${IMAGE_EXTENSIONS[contentType]}`;

/** 指定した Product のサムネイルのキーか (ほかの Product の画像を登録・削除しないように確かめる) */
export const isThumbnailKeyOf = (productId: string, key: string): boolean =>
  key.startsWith(keyPrefix(productId));
