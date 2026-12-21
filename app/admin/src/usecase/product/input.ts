import type { ProductListQueryInput } from "@portfolio/schema";

/** 概要に挿入するメディア (画像・動画) のファイル。中身はストリームで受け取る */
export type ProductMediaInput = {
  contentType: string;
  /** 宣言したサイズ (Content-Length) */
  size: number;
  data: ReadableStream<Uint8Array>;
};

/** 管理画面のエディタの入力 */
export type ProductFormInput = {
  title: string;
  /** 概要 (Markdown) */
  summary: string;
  /** 公開 (published) / 下書き (draft) */
  status: string;
  /** 紐付ける既存の使用技術の ID */
  technologyIds: string[];
  /** 保存と同時に登録して紐付ける使用技術の名前 */
  newTechnologyNames: string[];
  /** 新しく選んだサムネイルの画像。選んでいなければ null */
  thumbnail: { contentType: string; data: ArrayBuffer } | null;
  /** 登録済みのサムネイルを外す (編集のみ。新しい画像を選んだときは無視する) */
  removeThumbnail: boolean;
};

/** 一覧の検索条件 (URL クエリの値。不正な値は既定値に丸める) */
export type ProductListQuery = ProductListQueryInput;
