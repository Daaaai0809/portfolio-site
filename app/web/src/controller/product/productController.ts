import type { Paginated, Result } from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import type {
  ProductContentInput,
  ProductCreationInput,
  ProductListQuery,
  ProductOutput,
  ProductSummaryOutput,
  ProductViewInput,
  IProductInteractor,
} from "../../usecase/product";
import { type Audience, BaseController, type Permissions } from "../baseController";

type ProductMethod =
  | "list"
  | "get"
  | "getPublishedSummary"
  | "create"
  | "update"
  | "delete"
  | "deleteThumbnail";

/**
 * 公開サイトは一覧と詳細の取得、公開済みの概要 (OGP 画像のルート) の取得のみ。
 * それ以外は admin (AdminService) からのみ呼び出せる
 */
const PERMISSIONS: Permissions<ProductMethod> = {
  list: ["public", "admin"],
  get: ["public", "admin"],
  getPublishedSummary: ["public"],
  create: ["admin"],
  update: ["admin"],
  delete: ["admin"],
  deleteThumbnail: ["admin"],
};

/** Product の入り口。公開サイトのルートと AdminService (RPC) から呼び出す */
@injectable()
export class ProductController extends BaseController<ProductMethod> {
  constructor(
    @inject(TOKENS.PRODUCT_INTERACTOR) private readonly interactor: IProductInteractor,
    @inject(TOKENS.AUDIENCE) audience: Audience,
  ) {
    super(audience, PERMISSIONS);
  }

  /** Product の一覧。公開サイトは公開済みだけを返し (状態の絞り込みは無視する)、admin は下書きを含める */
  list(query: ProductListQuery = {}): Promise<Result<Paginated<ProductSummaryOutput>>> {
    return this.valid("list", () =>
      this.interactor.list(query, { includeDrafts: this.audience === "admin" }),
    );
  }

  /**
   * Product の詳細
   * 公開サイトは公開済みだけを返し、閲覧数を 1 増やす (bot は除く)。admin は下書きも返し、閲覧数は増やさない
   */
  get(id: string, view: ProductViewInput = {}): Promise<Result<ProductOutput>> {
    return this.valid("get", () =>
      this.audience === "admin" ? this.interactor.get(id) : this.interactor.getPublished(id, view),
    );
  }

  /** 公開済みの Product の概要。閲覧数は増やさない (/products/:id/og.png のルートで、公開中の確認とタイトル・編集日の取得に使う) */
  getPublishedSummary(id: string): Promise<Result<ProductSummaryOutput>> {
    return this.valid("getPublishedSummary", () => this.interactor.getPublishedSummary(id));
  }

  create(input: ProductCreationInput): Promise<Result<ProductOutput>> {
    return this.valid("create", () => this.interactor.create(input));
  }

  update(id: string, input: ProductContentInput): Promise<Result<ProductOutput>> {
    return this.valid("update", () => this.interactor.update(id, input));
  }

  delete(id: string): Promise<Result<null>> {
    return this.valid("delete", () => this.interactor.delete(id));
  }

  /** 登録済みのサムネイルを 1 枚削除する */
  deleteThumbnail(productId: string, thumbnailId: string): Promise<Result<null>> {
    return this.valid("deleteThumbnail", () =>
      this.interactor.deleteThumbnail(productId, thumbnailId),
    );
  }
}
