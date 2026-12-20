import type { BlogListQueryInput, Paginated, Result } from "@portfolio/schema";
import type { Blog, BlogContent, BlogSummary } from "./blog";

/**
 * ブログの永続化
 * NOTE: 保存先での検証 (入力の誤り・存在しない・存在しないタグ) の結果を Usecase に伝えるため、Result で返す
 */
export interface IBlogRepository {
  /** 下書きを含めて検索する (タイトルの部分一致・タグの AND・状態・ソート・ページネーション) */
  search(query: BlogListQueryInput): Promise<Result<Paginated<BlogSummary>>>;
  findById(id: string): Promise<Result<Blog>>;
  create(content: BlogContent): Promise<Result<Blog>>;
  /** ブログ (の内容) を保存する */
  update(blog: Blog): Promise<Result<Blog>>;
  /** ブログを物理削除する (タグとの紐づけも消える) */
  delete(id: string): Promise<Result<null>>;
}
