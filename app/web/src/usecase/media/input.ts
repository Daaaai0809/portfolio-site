import type { ImageUploadInput, MediaUploadInput } from "@portfolio/schema";

/** 画像の保存の入力 (中身をすべて読み込んであるもの。経歴のアイコンなど) */
export type ImageUploadContentInput = ImageUploadInput;

/** メディア (画像・動画) の保存の入力 (中身は ReadableStream。ブログの本文に挿入する画像・動画) */
export type MediaUploadContentInput = MediaUploadInput;
