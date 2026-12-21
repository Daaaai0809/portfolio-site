// NOTE: admin の API (FE - BE 間) の型。ブラウザで動くコード (island・api client) からも参照するため、型だけを置く (サーバー側のコードを import しない)

/** タグの作成・編集のリクエスト (JSON) */
export type TagRequest = {
  name: string;
};

/** タグのレスポンス */
export type TagResponse = {
  id: string;
  name: string;
  /** タグが付いているブログの件数 (下書きを含む) */
  blogCount: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};
