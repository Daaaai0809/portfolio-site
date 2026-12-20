// NOTE: admin の API (FE - BE 間) の型。ブラウザで動くコード (island・api client) からも参照するため、型だけを置く (サーバー側のコードを import しない)

/**
 * 使用技術の作成・編集のリクエスト (multipart/form-data の項目)
 * - name: 技術名
 * - icon: 新しく選んだアイコンの画像 (ファイル)。選んでいなければ空
 * - removeIcon: "on" なら登録済みのアイコンを外す (編集のみ)
 */
export type TechnologyFormField = "name" | "icon" | "removeIcon";

/** 使用技術のレスポンス */
export type TechnologyResponse = {
  id: string;
  name: string;
  /** アイコンの画像のキー。未設定は null */
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  /** この技術を使った Product の件数 (下書きを含む) */
  productCount: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
};
