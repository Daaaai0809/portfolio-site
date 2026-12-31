import type { PublishStatus, SortKey, SortOrder } from "@portfolio/schema";
import type { Blog, NewBlog } from "./blog";

/** ブログの一覧の検索条件 */
export type BlogSearchCondition = {
  /** タイトルの部分一致 */
  keyword?: string;
  /** 指定したタグをすべて持つブログ (AND)。空なら絞り込まない */
  tagIds: string[];
  /** 公開状態で絞り込む。未指定なら絞り込まない */
  status?: PublishStatus;
  sort: SortKey;
  order: SortOrder;
  offset: number;
  limit: number;
};

export type BlogSearchResult = {
  blogs: Blog[];
  /** 条件に合うブログの総件数 (offset / limit によらない) */
  total: number;
};

/** 取得するブログの条件 */
export type BlogFilter = {
  /** 公開状態で絞り込む。未指定なら絞り込まない */
  status?: PublishStatus;
};

/** ブログの永続化 (タグの紐づけを含む) */
export interface IBlogRepository {
  search(condition: BlogSearchCondition): Promise<BlogSearchResult>;
  findById(id: string, filter?: BlogFilter): Promise<Blog | undefined>;
  /** 閲覧数を 1 増やし、増やした後のブログを返す (編集日は変えない)。条件に合わなければ undefined */
  incrementViews(id: string, filter?: BlogFilter): Promise<Blog | undefined>;
  /** ブログを作成する。存在しないタグを指定したら UnknownTagError を投げる (何も保存しない) */
  create(id: string, blog: NewBlog): Promise<Blog>;
  /**
   * ブログ (の内容とタグ) を保存し、編集日を更新する。存在しなければ undefined
   * 存在しないタグを指定したら UnknownTagError を投げる (何も保存しない)
   */
  update(blog: Blog): Promise<Blog | undefined>;
  /**
   * 生成した要約を保存する (編集日は変えない)
   * @param body 要約の元にした本文。生成している間に本文が編集されていたら、何も保存しない
   */
  saveSummary(id: string, summary: string, body: string): Promise<void>;
  /** ブログを削除し、削除したブログを返す (タグとの紐づけも消える)。存在しなければ undefined */
  delete(id: string): Promise<Blog | undefined>;
}
