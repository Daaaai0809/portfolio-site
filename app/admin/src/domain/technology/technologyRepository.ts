import type { Result } from "@portfolio/schema";
import type { Technology, TechnologyContent } from "./technology";

/**
 * 使用技術の永続化
 * NOTE: 保存先での検証 (入力の誤り・存在しない・重複) の結果を Usecase に伝えるため、Result で返す
 */
export interface ITechnologyRepository {
  /** すべての使用技術を技術名の順に返す (Product の件数は下書きを含む) */
  findAll(): Promise<Result<Technology[]>>;
  findById(id: string): Promise<Result<Technology>>;
  /** 使用技術を作成する。技術名が重複したら CONFLICT */
  create(content: TechnologyContent): Promise<Result<Technology>>;
  /**
   * 使用技術 (の内容) を保存する。技術名が重複したら CONFLICT
   * NOTE: アイコンを差し替え・外したときの古い画像は保存先が削除する
   */
  update(technology: Technology): Promise<Result<Technology>>;
  /** 使用技術を削除する (Product との紐づけも消える。Product は残る) */
  delete(id: string): Promise<Result<null>>;
}
