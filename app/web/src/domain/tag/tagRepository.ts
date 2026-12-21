import type { Tag, TagWithBlogCount } from "./tag";

/** ブログの件数の数え方 */
export type BlogCountScope = {
  /** 下書きのブログも数えるか (false なら公開済みのブログだけを数える) */
  includeDrafts: boolean;
};

/** タグの永続化 */
export interface ITagRepository {
  /** すべてのタグをタグ名の順に、付いているブログの件数とともに返す */
  findAllWithBlogCount(scope: BlogCountScope): Promise<TagWithBlogCount[]>;
  findById(id: string): Promise<Tag | undefined>;
  /** タグが付いているブログの件数 */
  countBlogs(id: string, scope: BlogCountScope): Promise<number>;
  /** タグを作成する。タグ名が重複したら DuplicateTagNameError を投げる */
  create(id: string, name: string): Promise<Tag>;
  /** タグ (のタグ名) を保存する。存在しなければ undefined。タグ名が重複したら DuplicateTagNameError を投げる */
  update(tag: Tag): Promise<Tag | undefined>;
  /** タグを削除し、削除したタグを返す (ブログとの紐づけも消える)。存在しなければ undefined */
  delete(id: string): Promise<Tag | undefined>;
}
