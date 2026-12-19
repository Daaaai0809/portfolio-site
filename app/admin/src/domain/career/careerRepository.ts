import type { Result } from "@portfolio/schema";
import type { Career, CareerContent } from "./career";

/**
 * 経歴の永続化
 * NOTE: 保存先での検証 (入力の誤り・存在しない・競合) の結果を Usecase に伝えるため、Result で返す
 */
export interface ICareerRepository {
  /** すべての経歴を表示順に返す */
  findAll(): Promise<Result<Career[]>>;
  findById(id: string): Promise<Result<Career>>;
  /** 経歴を表示順の末尾に追加する */
  create(content: CareerContent): Promise<Result<Career>>;
  /** 経歴 (の内容) を保存する */
  update(career: Career): Promise<Result<Career>>;
  delete(id: string): Promise<Result<null>>;
  /** 渡した ID の順に並べ替え、並べ替えた一覧を返す */
  reorder(ids: string[]): Promise<Result<Career[]>>;
}
