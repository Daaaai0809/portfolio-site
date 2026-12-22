import type { PublishStatus, SortKey, SortOrder } from "@portfolio/schema";
import type { NewProduct, Product, TechnologyToRegister } from "./product";
import type { ProductThumbnail } from "./thumbnail";

/** Product の一覧の検索条件 */
export type ProductSearchCondition = {
  /** タイトルの部分一致 */
  keyword?: string;
  /** 指定した使用技術をすべて使う Product (AND)。空なら絞り込まない */
  technologyIds: string[];
  /** 公開状態で絞り込む。未指定なら絞り込まない */
  status?: PublishStatus;
  sort: SortKey;
  order: SortOrder;
  offset: number;
  limit: number;
};

export type ProductSearchResult = {
  products: Product[];
  /** 条件に合う Product の総件数 (offset / limit によらない) */
  total: number;
};

/** 取得する Product の条件 */
export type ProductFilter = {
  /** 公開状態で絞り込む。未指定なら絞り込まない */
  status?: PublishStatus;
};

/** Product の永続化 (サムネイル・使用技術の紐づけを含む) */
export interface IProductRepository {
  search(condition: ProductSearchCondition): Promise<ProductSearchResult>;
  findById(id: string, filter?: ProductFilter): Promise<Product | undefined>;
  /** 閲覧数を 1 増やし、増やした後の Product を返す (編集日は変えない)。条件に合わなければ undefined */
  incrementViews(id: string, filter?: ProductFilter): Promise<Product | undefined>;
  /**
   * Product を作成する
   * technologies の使用技術を登録して紐付ける (同じ名前の使用技術がすでにあれば、それに紐付ける)
   * 存在しない使用技術の ID を指定したら UnknownTechnologyError を投げる (何も保存しない)
   */
  create(id: string, product: NewProduct, technologies: TechnologyToRegister[]): Promise<Product>;
  /**
   * Product (の内容・サムネイル・使用技術) を保存し、編集日を更新する。存在しなければ undefined (使用技術も登録しない)
   * technologies の扱い・存在しない使用技術の ID の扱いは create と同じ
   * 保存する時点で登録済みのサムネイルのキーが registeredThumbnailKeys (順序は問わない) と異なれば、ThumbnailsChangedError を投げる (何も保存しない)
   */
  update(
    product: Product,
    technologies: TechnologyToRegister[],
    registeredThumbnailKeys: string[],
  ): Promise<Product | undefined>;
  /** Product を削除し、削除した Product を返す (サムネイル・使用技術との紐づけも消える。使用技術は残る)。存在しなければ undefined */
  delete(id: string): Promise<Product | undefined>;
  /** サムネイルを 1 枚削除し、削除したサムネイルを返す (Product の編集日は変えない)。その Product のものでなければ undefined */
  deleteThumbnail(productId: string, thumbnailId: string): Promise<ProductThumbnail | undefined>;
}
