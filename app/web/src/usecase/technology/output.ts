import type { Technology } from "../../domain/technology/technology";

/** 使用技術の出力 (RPC で返せるプレーンなオブジェクト) */
export type TechnologyOutput = {
  id: string;
  name: string;
  /** アイコンの画像のキー。未設定は null */
  iconKey: string | null;
  /** アイコンの配信 URL (未設定ならデフォルトアイコン) */
  iconUrl: string;
  createdAt: Date;
  updatedAt: Date;
};

/** 使用技術と、その技術を使った Product の件数 */
export type TechnologyWithProductCountOutput = TechnologyOutput & {
  productCount: number;
};

/** Domain の使用技術を出力にする。iconUrl はアイコンの配信 URL (未設定ならデフォルトアイコン) */
export const toOutput = (technology: Technology, iconUrl: string): TechnologyOutput => ({
  id: technology.id,
  name: technology.name,
  iconKey: technology.iconKey,
  iconUrl,
  createdAt: technology.createdAt,
  updatedAt: technology.updatedAt,
});
