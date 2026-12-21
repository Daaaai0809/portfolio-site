// NOTE: admin の API (FE - BE 間) の型。ブラウザで動くコード (island・api client) からも参照するため、型だけを置く (サーバー側のコードを import しない)

/** 現在の所属の編集のリクエスト (JSON)。空は未登録と同じ扱い (公開サイトの Home には何も表示しない) */
export type ProfileOrgRequest = {
  currentOrg: string;
};

/** 現在の所属のレスポンス */
export type ProfileOrgResponse = {
  /** 現在の所属。未登録は空 */
  currentOrg: string;
  /** 最後に保存した日時 (ISO 8601)。未登録は null */
  updatedAt: string | null;
};
