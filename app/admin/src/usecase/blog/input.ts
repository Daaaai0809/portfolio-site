import type { BlogListQueryInput } from "@portfolio/schema";

/** 本文に挿入するメディア (画像・動画) のファイル。中身はストリームで受け取る */
export type BlogMediaInput = {
  contentType: string;
  /** 宣言したサイズ (Content-Length) */
  size: number;
  data: ReadableStream<Uint8Array>;
};

/** 管理画面のエディタの入力 */
export type BlogFormInput = {
  title: string;
  /** 本文 (Markdown) */
  body: string;
  /** 公開 (published) / 下書き (draft) */
  status: string;
  tagIds: string[];
};

/** 一覧の検索条件 (URL クエリの値。不正な値は既定値に丸める) */
export type BlogListQuery = BlogListQueryInput;
