import type { Technology, TechnologyContent, TechnologyWithProductCount } from "./technology";

/** Product の件数の数え方 */
export type ProductCountScope = {
  /** 下書きの Product も数えるか (false なら公開済みの Product だけを数える) */
  includeDrafts: boolean;
};

/** 使用技術の永続化 */
export interface ITechnologyRepository {
  /** すべての使用技術を技術名の順に、その技術を使った Product の件数とともに返す */
  findAllWithProductCount(scope: ProductCountScope): Promise<TechnologyWithProductCount[]>;
  findById(id: string): Promise<Technology | undefined>;
  /** 使用技術に紐づく Product の件数 */
  countProducts(id: string, scope: ProductCountScope): Promise<number>;
  /** 使用技術を作成する。技術名が重複したら DuplicateTechnologyNameError を投げる */
  create(id: string, content: TechnologyContent): Promise<Technology>;
  /** 使用技術 (の内容) を保存する。存在しなければ undefined。技術名が重複したら DuplicateTechnologyNameError を投げる */
  update(technology: Technology): Promise<Technology | undefined>;
  /** 使用技術を削除し、削除した使用技術を返す (Product との紐づけも消える)。存在しなければ undefined */
  delete(id: string): Promise<Technology | undefined>;
  /** 指定したアイコンを参照している使用技術があるか */
  existsByIconKey(iconKey: string): Promise<boolean>;
}
