import type { Paginated, ProductListQueryInput, Result } from "@portfolio/schema";
import type { Product, ProductContent, ProductSummary, ProductThumbnailFile } from "./product";

/**
 * Product の永続化
 * NOTE: 保存先での検証 (入力の誤り・存在しない・存在しない使用技術・サムネイルの画像が無い) の結果を Usecase に伝えるため、Result で返す
 */
export interface IProductRepository {
  /** 下書きを含めて検索する (タイトルの部分一致・使用技術の AND・状態・ソート・ページネーション) */
  search(query: ProductListQueryInput): Promise<Result<Paginated<ProductSummary>>>;
  findById(id: string): Promise<Result<Product>>;
  /** 指定した ID で Product を作成する (サムネイルを先に saveThumbnail で保存できるよう、ID は呼び出し側で決める) */
  create(id: string, content: ProductContent): Promise<Result<Product>>;
  /**
   * Product (の内容) を保存する
   * 取得した後に登録済みのサムネイルが変わっていれば、サムネイル (thumbnailKeys) の VALIDATION_ERROR を返す (何も保存しない)
   */
  update(product: Product): Promise<Result<Product>>;
  /** Product を物理削除する (サムネイル・使用技術との紐づけも消える。使用技術は残る) */
  delete(id: string): Promise<Result<null>>;
  /**
   * サムネイルの画像を保存し、キーを返す (Product がまだ無くてもよい)
   * 登録するには、返したキーを thumbnailKeys に入れて create / update で保存する
   */
  saveThumbnail(productId: string, file: ProductThumbnailFile): Promise<Result<{ key: string }>>;
  /** 登録済みのサムネイルを 1 枚、画像も含めて削除する */
  deleteThumbnail(productId: string, thumbnailId: string): Promise<Result<null>>;
}
