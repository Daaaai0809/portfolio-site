import type { Paginated, ProductListQueryInput, Result } from "@portfolio/schema";
import type { Product, ProductContent, ProductSummary } from "./product";

/**
 * Product の永続化
 * NOTE: 保存先での検証 (入力の誤り・存在しない・存在しない使用技術・サムネイルの画像が無い) の結果を Usecase に伝えるため、Result で返す
 */
export interface IProductRepository {
  /** 下書きを含めて検索する (タイトルの部分一致・使用技術の AND・状態・ソート・ページネーション) */
  search(query: ProductListQueryInput): Promise<Result<Paginated<ProductSummary>>>;
  findById(id: string): Promise<Result<Product>>;
  create(content: ProductContent): Promise<Result<Product>>;
  /** Product (の内容) を保存する */
  update(product: Product): Promise<Result<Product>>;
  /** Product を物理削除する (使用技術との紐づけも消える。使用技術は残る) */
  delete(id: string): Promise<Result<null>>;
}
