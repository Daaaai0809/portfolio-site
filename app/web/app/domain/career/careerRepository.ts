import type { Career, CareerContent } from "./career";

/** 経歴の永続化 */
export interface ICareerRepository {
  /** すべての経歴を表示順に返す */
  findAll(): Promise<Career[]>;
  findById(id: string): Promise<Career | undefined>;
  /** 経歴を表示順の末尾に追加する */
  append(id: string, content: CareerContent): Promise<Career>;
  /** 経歴の内容を置き換える。存在しなければ undefined */
  update(id: string, content: CareerContent): Promise<Career | undefined>;
  /** 経歴を削除し、削除した経歴を返す。存在しなければ undefined */
  delete(id: string): Promise<Career | undefined>;
  /** 指定したアイコンを参照している経歴があるか */
  existsByIconKey(iconKey: string): Promise<boolean>;
  /**
   * 渡した ID の順に表示順を 0 から振り直す
   * ID の集合がいまの経歴と一致しなければ何も変えずに false を返す (確認と更新は同時に行う)
   */
  reorder(ids: string[]): Promise<boolean>;
}
