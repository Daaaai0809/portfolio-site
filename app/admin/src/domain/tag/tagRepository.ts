import type { Result } from "@portfolio/schema";
import type { Tag } from "./tag";

/**
 * タグの永続化
 * NOTE: 保存先での検証 (入力の誤り・存在しない・重複) の結果を Usecase に伝えるため、Result で返す
 */
export interface ITagRepository {
  /** すべてのタグをタグ名の順に返す (ブログの件数は下書きを含む) */
  findAll(): Promise<Result<Tag[]>>;
  findById(id: string): Promise<Result<Tag>>;
  /** タグを作成する。タグ名が重複したら CONFLICT */
  create(name: string): Promise<Result<Tag>>;
  /** タグ (のタグ名) を保存する。タグ名が重複したら CONFLICT */
  update(tag: Tag): Promise<Result<Tag>>;
  /** タグを削除する (ブログとの紐づけも消える。ブログは残る) */
  delete(id: string): Promise<Result<null>>;
}
