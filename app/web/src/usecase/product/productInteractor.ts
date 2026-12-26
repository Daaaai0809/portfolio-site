import {
  appError,
  err,
  generateId,
  isId,
  ok,
  type Paginated,
  parseInput,
  productCreateInputSchema,
  PRODUCT_THUMBNAILS_CHANGED,
  productListQuerySchema,
  productUpdateInputSchema,
  type Result,
  toOffset,
  toPaginated,
} from "@portfolio/schema";
import { inject, injectable } from "inversify";
import { TOKENS } from "../../di/tokens";
import { isBot } from "../../domain/blog/bot";
import {
  newProduct,
  type Product,
  type TechnologyToRegister,
  ThumbnailsChangedError,
  UnknownTechnologyError,
} from "../../domain/product/product";
import type { IProductRepository } from "../../domain/product/productRepository";
import { isThumbnailKeyOf, type ProductThumbnail } from "../../domain/product/thumbnail";
import type { IStorage } from "../../domain/storage/storage";
import { DEFAULT_ICON_PATH } from "../../domain/technology/technology";
import type { IUnusedMediaRemover } from "../media";
import type {
  ProductContentInput,
  ProductCreationInput,
  ProductListQuery,
  ProductListScope,
  ProductViewInput,
} from "./input";
import {
  type ImageUrlResolver,
  type ProductOutput,
  type ProductSummaryOutput,
  toOutput,
  toSummaryOutput,
} from "./output";

export interface IProductInteractor {
  /**
   * Product の一覧 (タイトルの部分一致・使用技術の AND・状態・ソート・ページネーション)
   * 公開サイトは公開済みだけを、admin は下書きを含めて扱う
   */
  list(
    query: ProductListQuery,
    scope: ProductListScope,
  ): Promise<Result<Paginated<ProductSummaryOutput>>>;
  /** 公開済みの Product の詳細。閲覧数を 1 増やす (bot は除く)。下書き・存在しないなら NOT_FOUND */
  getPublished(id: string, view: ProductViewInput): Promise<Result<ProductOutput>>;
  /** 公開済みの Product の概要 (summary を含まない)。閲覧数は増やさない (OGP 画像など、詳細を読む以外の用途で引く) */
  getPublishedSummary(id: string): Promise<Result<ProductSummaryOutput>>;
  /** Product の詳細 (下書きを含む)。閲覧数は増やさない */
  get(id: string): Promise<Result<ProductOutput>>;
  /**
   * Product を作成する。公開状態で作るなら、作成日時を投稿日にする
   * 新しい技術名はその場で使用技術として登録して紐付ける (同じ名前の使用技術があればそれに紐付ける)
   * サムネイルは先に IMediaInteractor.uploadProductThumbnail で保存し、そのときの Product の ID を id に、キーを表示順に thumbnailKeys に渡す
   */
  create(input: ProductCreationInput): Promise<Result<ProductOutput>>;
  /**
   * Product を編集する (すべての項目と使用技術を置き換える)。初めて公開するときは、その日時を投稿日にする
   * thumbnailKeys から外したサムネイルは、画像も削除する
   * 概要から外したメディアは、ほかの本文で使われていなければ削除する
   * 登録済みのサムネイルが registeredThumbnailKeys と異なれば、何も変えずに VALIDATION_ERROR を返す
   */
  update(id: string, input: ProductContentInput): Promise<Result<ProductOutput>>;
  /** Product を物理削除する (使用技術との紐づけも消える。使用技術は残る)。サムネイルと、ほかの本文で使われていない概要のメディアも削除する */
  delete(id: string): Promise<Result<null>>;
  /** 登録済みのサムネイルを 1 枚削除する (画像も削除する)。その Product のものでなければ NOT_FOUND */
  deleteThumbnail(productId: string, thumbnailId: string): Promise<Result<null>>;
}

const notFound = () => err(appError("NOT_FOUND", "Product が見つかりません"));
const unknownTechnology = () =>
  err(
    appError("VALIDATION_ERROR", "存在しない使用技術が指定されています", {
      technologyIds: ["使用技術を選び直してください"],
    }),
  );
const thumbnailNotFound = () =>
  err(
    appError("VALIDATION_ERROR", "サムネイルの画像が見つかりません", {
      thumbnailKeys: ["サムネイルの画像をアップロードし直してください"],
    }),
  );

const thumbnailsChanged = () =>
  err(
    appError("VALIDATION_ERROR", PRODUCT_THUMBNAILS_CHANGED, {
      thumbnailKeys: [PRODUCT_THUMBNAILS_CHANGED],
    }),
  );

/** 新しい技術名を、登録するときの ID と組にする */
const toRegister = (names: string[]): TechnologyToRegister[] =>
  names.map((name) => ({ id: generateId(), name }));

@injectable()
export class ProductInteractor implements IProductInteractor {
  readonly #urls: ImageUrlResolver;

  constructor(
    @inject(TOKENS.PRODUCT_REPOSITORY) private readonly products: IProductRepository,
    @inject(TOKENS.STORAGE) private readonly storage: IStorage,
    @inject(TOKENS.UNUSED_MEDIA_REMOVER) private readonly unusedMedia: IUnusedMediaRemover,
  ) {
    this.#urls = {
      thumbnailUrl: (key) => this.storage.getUrl(key),
      iconUrl: (key) => (key === null ? DEFAULT_ICON_PATH : this.storage.getUrl(key)),
    };
  }

  async list(
    query: ProductListQuery,
    scope: ProductListScope,
  ): Promise<Result<Paginated<ProductSummaryOutput>>> {
    const parsed = parseInput(productListQuerySchema, query);
    if (!parsed.ok) return parsed;
    const { keyword, technologyIds, status, sort, order, page, perPage } = parsed.data;
    const { products, total } = await this.products.search({
      keyword,
      technologyIds,
      status: scope.includeDrafts ? status : "published",
      sort,
      order,
      offset: toOffset({ page, perPage }),
      limit: perPage,
    });
    return ok(
      toPaginated(
        products.map((product) => toSummaryOutput(product, this.#urls)),
        total,
        { page, perPage },
      ),
    );
  }

  async getPublished(id: string, view: ProductViewInput): Promise<Result<ProductOutput>> {
    if (!isId(id)) return notFound();
    const filter = { status: "published" } as const;
    const product = isBot(view.userAgent)
      ? await this.products.findById(id, filter)
      : await this.products.incrementViews(id, filter);
    return product ? ok(this.toOutput(product)) : notFound();
  }

  async getPublishedSummary(id: string): Promise<Result<ProductSummaryOutput>> {
    const product = isId(id)
      ? await this.products.findById(id, { status: "published" })
      : undefined;
    return product ? ok(toSummaryOutput(product, this.#urls)) : notFound();
  }

  async get(id: string): Promise<Result<ProductOutput>> {
    const product = isId(id) ? await this.products.findById(id) : undefined;
    return product ? ok(this.toOutput(product)) : notFound();
  }

  async create(input: ProductCreationInput): Promise<Result<ProductOutput>> {
    const parsed = parseInput(productCreateInputSchema, input);
    if (!parsed.ok) return parsed;
    const { id = generateId(), newTechnologyNames, thumbnailKeys, ...content } = parsed.data;
    const thumbnails = await this.resolveThumbnails(id, thumbnailKeys, []);
    if (!thumbnails) return thumbnailNotFound();

    try {
      const product = await this.products.create(
        id,
        newProduct({ ...content, thumbnails }, new Date()),
        toRegister(newTechnologyNames),
      );
      return ok(this.toOutput(product));
    } catch (e) {
      if (e instanceof UnknownTechnologyError) return unknownTechnology();
      throw e;
    }
  }

  async update(id: string, input: ProductContentInput): Promise<Result<ProductOutput>> {
    const parsed = parseInput(productUpdateInputSchema, input);
    if (!parsed.ok) return parsed;
    const { newTechnologyNames, thumbnailKeys, registeredThumbnailKeys, ...content } = parsed.data;

    const current = isId(id) ? await this.products.findById(id) : undefined;
    if (!current) return notFound();
    const previousThumbnails = current.thumbnails;
    const previousSummary = current.summary;
    // NOTE: ここで一致しても保存までに変わりうるため、repository が保存と同じトランザクションの中でも比べる
    if (
      previousThumbnails.length !== registeredThumbnailKeys.length ||
      previousThumbnails.some(({ key }) => !registeredThumbnailKeys.includes(key))
    ) {
      return thumbnailsChanged();
    }
    const thumbnails = await this.resolveThumbnails(id, thumbnailKeys, previousThumbnails);
    if (!thumbnails) return thumbnailNotFound();

    current.content = { ...content, thumbnails };
    let product: Product | undefined;
    try {
      product = await this.products.update(
        current,
        toRegister(newTechnologyNames),
        registeredThumbnailKeys,
      );
    } catch (e) {
      if (e instanceof UnknownTechnologyError) return unknownTechnology();
      if (e instanceof ThumbnailsChangedError) return thumbnailsChanged();
      throw e;
    }
    if (!product) return notFound();
    await Promise.all([
      this.deleteThumbnailImages(
        previousThumbnails.filter(({ key }) => !thumbnailKeys.includes(key)),
      ),
      this.unusedMedia.removeUnused(previousSummary, product.summary),
    ]);
    return ok(this.toOutput(product));
  }

  async delete(id: string): Promise<Result<null>> {
    const product = isId(id) ? await this.products.delete(id) : undefined;
    if (!product) return notFound();
    await Promise.all([
      this.deleteThumbnailImages(product.thumbnails),
      this.unusedMedia.removeUnused(product.summary),
    ]);
    return ok(null);
  }

  async deleteThumbnail(productId: string, thumbnailId: string): Promise<Result<null>> {
    const thumbnail =
      isId(productId) && isId(thumbnailId)
        ? await this.products.deleteThumbnail(productId, thumbnailId)
        : undefined;
    if (!thumbnail) return err(appError("NOT_FOUND", "サムネイルが見つかりません"));
    await this.deleteThumbnailImages([thumbnail]);
    return ok(null);
  }

  private toOutput(product: Product): ProductOutput {
    return toOutput(product, this.#urls);
  }

  /**
   * 指定したキーを表示順のサムネイルにする。登録済みのものは ID を保ち、新しいものには ID を付ける
   * 新しい画像が保存されていない・ほかの Product の画像なら undefined
   */
  private async resolveThumbnails(
    productId: string,
    keys: string[],
    registered: ProductThumbnail[],
  ): Promise<ProductThumbnail[] | undefined> {
    const thumbnails: ProductThumbnail[] = [];
    for (const key of keys) {
      const existing = registered.find((thumbnail) => thumbnail.key === key);
      if (!existing && !(isThumbnailKeyOf(productId, key) && (await this.storage.exists(key)))) {
        return undefined;
      }
      thumbnails.push(existing ?? { id: generateId(), key });
    }
    return thumbnails;
  }

  /**
   * Product から外したサムネイルの画像を削除する (キーに Product の ID が入るため、ほかの Product からは参照されない)
   * NOTE: Product の更新・削除はすでに済んでいるため、削除に失敗しても操作自体は成功として扱う (画像が残るだけ)
   */
  private async deleteThumbnailImages(thumbnails: ProductThumbnail[]): Promise<void> {
    await Promise.all(
      thumbnails.map(async ({ key }) => {
        try {
          await this.storage.delete(key);
        } catch (e) {
          console.warn("Product のサムネイルの削除に失敗しました", key, e);
        }
      }),
    );
  }
}
