import type { Technology } from "../../domain/technology/technology";

/** 使用技術の出力 (ページ・API から JSON で返せるプレーンなオブジェクト) */
export type TechnologyOutput = {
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

export const toOutput = (technology: Technology): TechnologyOutput => ({
  id: technology.id,
  name: technology.name,
  iconKey: technology.iconKey,
  iconUrl: technology.iconUrl,
  productCount: technology.productCount,
  createdAt: technology.createdAt.toISOString(),
  updatedAt: technology.updatedAt.toISOString(),
});
